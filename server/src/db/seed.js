import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import pool from './index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(__dirname, '../../db/schema.sql');

const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createRng(seed = 20261127) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function clampReading(val) {
  return Math.max(40, Math.min(600, Math.round(val)));
}

function generateReadingValue(slot, dayOffsetFromOldest, totalDays, rand) {
  // Subtle improving trend across the 45-day window (older days average slightly higher)
  const progress = dayOffsetFromOldest / Math.max(1, totalDays - 1);
  const trendAdjustment = (1 - progress) * 10;

  // Occasional higher-glycemic meal or stress day (~12% chance)
  const isSpike = rand() < 0.12;
  const isLowish = !isSpike && rand() < 0.08;

  switch (slot) {
    case 'Morning (fasting)': {
      let base = 92 + trendAdjustment * 0.6 + (rand() - 0.5) * 18;
      if (isSpike) base += 18 + rand() * 14;
      if (isLowish) base -= 12 + rand() * 8;
      return clampReading(base);
    }
    case 'After breakfast': {
      let base = 132 + trendAdjustment + (rand() - 0.5) * 28;
      if (isSpike) base += 28 + rand() * 24;
      if (isLowish) base -= 14 + rand() * 10;
      return clampReading(base);
    }
    case 'After lunch': {
      let base = 138 + trendAdjustment + (rand() - 0.5) * 32;
      if (isSpike) base += 32 + rand() * 30;
      if (isLowish) base -= 16 + rand() * 10;
      return clampReading(base);
    }
    case 'After dinner': {
      let base = 135 + trendAdjustment + (rand() - 0.5) * 30;
      if (isSpike) base += 26 + rand() * 28;
      if (isLowish) base -= 15 + rand() * 10;
      return clampReading(base);
    }
    default:
      return 110;
  }
}

async function seed() {
  const client = await pool.connect();

  try {
    console.log('Running schema.sql...');
    const schemaSql = await fs.readFile(SCHEMA_PATH, 'utf8');
    await client.query('BEGIN');
    await client.query(schemaSql);

    console.log('Clearing existing data...');
    await client.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');

    console.log('Creating demo user...');
    const passwordHash = await bcrypt.hash('Demo1234!', 10);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      ['Demo Patient', 'demo@sweety.com', passwordHash]
    );
    const demoUser = userResult.rows[0];

    console.log('Generating 45 days of realistic blood glucose readings...');
    const totalDays = 45;
    const today = new Date();
    today.setHours(12, 0, 0, 0);

    const rand = createRng();
    const values = [];
    const params = [];
    let paramIndex = 1;

    for (let i = 0; i < totalDays; i++) {
      const daysAgo = totalDays - 1 - i;
      const readingDate = new Date(today);
      readingDate.setDate(today.getDate() - daysAgo);
      const dateStr = formatLocalDate(readingDate);

      for (const slot of SLOTS) {
        // Keep the most recent 3 days fully populated; occasionally skip a single non-fasting slot on older days
        const shouldSkip =
          daysAgo > 2 && slot !== 'Morning (fasting)' && rand() < 0.08;
        if (shouldSkip) continue;

        const readingValue = generateReadingValue(slot, i, totalDays, rand);
        values.push(`($${paramIndex}, $${paramIndex + 1}, $${paramIndex + 2}, $${paramIndex + 3})`);
        params.push(demoUser.id, dateStr, slot, readingValue);
        paramIndex += 4;
      }
    }

    const insertSql = `
      INSERT INTO readings (user_id, reading_date, slot, value)
      VALUES ${values.join(', ')}
    `;
    const insertResult = await client.query(insertSql, params);

    await client.query('COMMIT');
    console.log(
      `Seeded user "${demoUser.name}" (${demoUser.email}) with ${insertResult.rowCount} readings across ${totalDays} days.`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
