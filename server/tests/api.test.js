import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/db/index.js';
import { closeRedis } from '../src/cache/redis.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(__dirname, '../db/schema.sql');

const runId = Date.now();
const testEmails = [];

function makeTestEmail(label) {
  const email = `jest-${label}-${runId}@sweety.test`;
  testEmails.push(email);
  return email;
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function registerUser(name, label, password = 'Password123!') {
  const email = makeTestEmail(label);
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });

  expect(res.status).toBe(201);
  return {
    email,
    password,
    token: res.body.token,
    user: res.body.user,
  };
}

beforeAll(async () => {
  // Ensure tables exist (safe on empty TEST_DATABASE_URL without touching existing data)
  const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
  await pool.query(schemaSql);
});

afterAll(async () => {
  // Clean up only Jest test accounts (ON DELETE CASCADE removes their readings)
  await pool.query("DELETE FROM users WHERE email LIKE 'jest-%@sweety.test'");
  await closeRedis();
  await pool.end();
});

describe('Auth & Isolation', () => {
  let userA;
  let userB;
  let userBReadingId;

  test('registers a new user, blocks duplicate email, and authenticates login + /me', async () => {
    userA = await registerUser('Alice Tester', 'auth-a');
    expect(userA.token).toBeTruthy();
    expect(userA.user.name).toBe('Alice Tester');
    expect(userA.user.email).toBe(userA.email);
    expect(userA.user.password_hash).toBeUndefined();

    // Duplicate email -> 409 Conflict
    const dupRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Duplicate', email: userA.email, password: 'Password123!' });
    expect(dupRes.status).toBe(409);

    // Wrong password -> 401
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: userA.email, password: 'WrongPassword!' });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error).toBe('Invalid email or password');

    // Valid login -> 200
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: userA.email, password: userA.password });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
    expect(loginRes.body.user.email).toBe(userA.email);

    // Protected /me without token -> 401
    const unauthMe = await request(app).get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    // Protected /me with token -> 200
    const authMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(authMe.status).toBe(200);
    expect(authMe.body.user.email).toBe(userA.email);
    expect(authMe.body.user.name).toBe('Alice Tester');
  });

  test('prevents User A from viewing, editing, or deleting User B readings', async () => {
    userB = await registerUser('Bob Tester', 'auth-b');

    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({
        reading_date: '2026-11-10',
        slot: 'Morning (fasting)',
        value: 98,
      });
    expect(createRes.status).toBe(201);
    userBReadingId = createRes.body.reading.id;

    // User A cannot see User B's reading in list
    const listA = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(listA.status).toBe(200);
    expect(listA.body.readings.some((r) => r.id === userBReadingId)).toBe(false);

    // User A cannot edit User B's reading
    const editAttempt = await request(app)
      .put(`/api/readings/${userBReadingId}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        reading_date: '2026-11-10',
        slot: 'Morning (fasting)',
        value: 150,
      });
    expect(editAttempt.status).toBe(404);

    // User A cannot delete User B's reading
    const deleteAttempt = await request(app)
      .delete(`/api/readings/${userBReadingId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(deleteAttempt.status).toBe(404);

    // User B still owns the unchanged reading
    const listB = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(listB.status).toBe(200);
    expect(listB.body.readings).toHaveLength(1);
    expect(listB.body.readings[0].value).toBe(98);
  });
});

describe('Readings Validation Rules', () => {
  let user;
  const testDate = '2026-11-12';
  const secondDate = '2026-11-11';
  let editableId;

  beforeAll(async () => {
    user = await registerUser('Validation User', 'validation');
  });

  test('rejects missing/empty value with exact message on POST and PUT', async () => {
    for (const emptyVal of [undefined, null, '', '   ']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({
          reading_date: testDate,
          slot: 'Morning (fasting)',
          value: emptyVal,
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Please enter a glucose value.');
    }
  });

  test('rejects values < 40, > 600, or non-integer decimals', async () => {
    for (const invalidVal of [39, 601, 120.5, '115.2', 'abc']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({
          reading_date: testDate,
          slot: 'Morning (fasting)',
          value: invalidVal,
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
    }
  });

  test('rejects future dates', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        reading_date: formatLocalDate(tomorrow),
        slot: 'Morning (fasting)',
        value: 105,
      });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('rejects duplicate slot on the same date and enforces max 4 readings per day', async () => {
    const slots = [
      { slot: 'Morning (fasting)', value: 94 },
      { slot: 'After breakfast', value: 132 },
      { slot: 'After lunch', value: 148 },
    ];

    for (const entry of slots) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ reading_date: testDate, ...entry });
      expect(res.status).toBe(201);
    }

    // Duplicate slot on same date -> exact slot message
    const dupSlotRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        reading_date: testDate,
        slot: 'After lunch',
        value: 152,
      });
    expect(dupSlotRes.status).toBe(400);
    expect(dupSlotRes.body.message).toBe(
      'You already have an After lunch reading for this date.'
    );

    // Add 4th slot
    const fourthRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        reading_date: testDate,
        slot: 'After dinner',
        value: 140,
      });
    expect(fourthRes.status).toBe(201);

    // Attempting a 5th reading on the same date -> max 4 message
    const fifthRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        reading_date: testDate,
        slot: 'After lunch',
        value: 150,
      });
    expect(fifthRes.status).toBe(400);
    expect(fifthRes.body.message).toBe('You can add only 4 readings per day.');

    // Create reading on secondDate and verify PUT validation rules
    const secondRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        reading_date: secondDate,
        slot: 'Morning (fasting)',
        value: 96,
      });
    expect(secondRes.status).toBe(201);
    editableId = secondRes.body.reading.id;

    // PUT empty value -> 400
    const putEmpty = await request(app)
      .put(`/api/readings/${editableId}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ reading_date: secondDate, slot: 'Morning (fasting)', value: '' });
    expect(putEmpty.status).toBe(400);
    expect(putEmpty.body.message).toBe('Please enter a glucose value.');

    // PUT moving into testDate (already has 4 readings) -> max 4 message
    const putOverLimit = await request(app)
      .put(`/api/readings/${editableId}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ reading_date: testDate, slot: 'Morning (fasting)', value: 99 });
    expect(putOverLimit.status).toBe(400);
    expect(putOverLimit.body.message).toBe('You can add only 4 readings per day.');
  });
});

describe('Reports Math & Empty States', () => {
  let user;

  beforeAll(async () => {
    user = await registerUser('Reports User', 'reports');

    // Previous month (Oct 2026): 100, 135, 160 -> avg = 395 / 3 = 131.7
    // Month-to-date (Nov 1 - Nov 15, 2026): 90, 140, 112, 155 -> avg = 497 / 4 = 124.3
    // Selected day (2026-11-15): 112, 155 -> avg = 267 / 2 = 133.5
    // Later in month (2026-11-20, should NOT be included when querying 2026-11-15): 220
    const fixtures = [
      { reading_date: '2026-10-05', slot: 'Morning (fasting)', value: 100 },
      { reading_date: '2026-10-20', slot: 'After breakfast', value: 135 },
      { reading_date: '2026-10-20', slot: 'After dinner', value: 160 },
      { reading_date: '2026-11-02', slot: 'Morning (fasting)', value: 90 },
      { reading_date: '2026-11-02', slot: 'After lunch', value: 140 },
      { reading_date: '2026-11-15', slot: 'After lunch', value: 155 },
      { reading_date: '2026-11-15', slot: 'Morning (fasting)', value: 112 },
      { reading_date: '2026-11-20', slot: 'After dinner', value: 220 },
    ];

    for (const item of fixtures) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user.token}`)
        .send(item);
      expect(res.status).toBe(201);
    }
  });

  test('computes exact daily, monthToDate, and previousMonth stats and chartData', async () => {
    const res = await request(app)
      .get('/api/reports?date=2026-11-15')
      .set('Authorization', `Bearer ${user.token}`);

    expect(res.status).toBe(200);
    expect(res.body.selectedDate).toBe('2026-11-15');

    // Daily
    expect(res.body.daily.dateRangeLabel).toBe('15 Nov 2026');
    expect(res.body.daily.highest).toBe(155);
    expect(res.body.daily.lowest).toBe(112);
    expect(res.body.daily.average).toBe(133.5);
    expect(res.body.daily.count).toBe(2);
    expect(res.body.daily.readings.map((r) => r.slot)).toEqual([
      'Morning (fasting)',
      'After lunch',
    ]);
    expect(res.body.daily.readings.map((r) => r.reading_date)).toEqual([
      '2026-11-15',
      '2026-11-15',
    ]);

    // Month-to-date (excludes 2026-11-20)
    expect(res.body.monthToDate.dateRangeLabel).toBe('1 Nov – 15 Nov 2026');
    expect(res.body.monthToDate.highest).toBe(155);
    expect(res.body.monthToDate.lowest).toBe(90);
    expect(res.body.monthToDate.average).toBe(124.3);
    expect(res.body.monthToDate.count).toBe(4);
    expect(res.body.monthToDate.chartData).toHaveLength(2);
    expect(res.body.monthToDate.chartData[0]).toMatchObject({
      date: '2026-11-02',
      average: 115,
      highest: 140,
      lowest: 90,
      count: 2,
    });
    expect(res.body.monthToDate.chartData[1]).toMatchObject({
      date: '2026-11-15',
      average: 133.5,
      highest: 155,
      lowest: 112,
      count: 2,
    });

    // Previous month
    expect(res.body.previousMonth.dateRangeLabel).toBe('1 Oct – 31 Oct 2026');
    expect(res.body.previousMonth.highest).toBe(160);
    expect(res.body.previousMonth.lowest).toBe(100);
    expect(res.body.previousMonth.average).toBe(131.7);
    expect(res.body.previousMonth.count).toBe(3);
  });

  test('returns nulls and count 0 for dates/months with no readings and 400 for invalid dates', async () => {
    const emptyRes = await request(app)
      .get('/api/reports?date=2025-01-15')
      .set('Authorization', `Bearer ${user.token}`);

    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.daily).toEqual({
      dateRangeLabel: '15 Jan 2025',
      highest: null,
      lowest: null,
      average: null,
      count: 0,
      readings: [],
    });
    expect(emptyRes.body.monthToDate).toEqual({
      dateRangeLabel: '1 Jan – 15 Jan 2025',
      highest: null,
      lowest: null,
      average: null,
      count: 0,
      chartData: [],
    });
    expect(emptyRes.body.previousMonth).toEqual({
      dateRangeLabel: '1 Dec – 31 Dec 2024',
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });

    const badRes = await request(app)
      .get('/api/reports?date=2026-02-30')
      .set('Authorization', `Bearer ${user.token}`);
    expect(badRes.status).toBe(400);
  });
});
