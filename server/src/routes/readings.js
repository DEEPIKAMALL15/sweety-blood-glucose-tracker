import { Router } from 'express';
import { query } from '../db/index.js';
import authenticate from '../middleware/auth.js';
import { invalidateUserReports } from '../cache/redis.js';
import {
  VALID_SLOTS,
  SELECT_READING_COLUMNS,
  SLOT_ORDER_SQL,
  getTodayDateString,
  isValidDateString,
} from '../utils/readingsHelpers.js';

const router = Router();

function parsePositiveInt(raw) {
  const str = String(raw ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * Validate glucose value, reading_date, and slot against Sweety's rules.
 * Returns { error } on failure or { value, reading_date, slot } on success.
 */
function validateReadingPayload({ value, reading_date, slot }) {
  if (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return { error: 'Please enter a glucose value.' };
  }

  let numericValue;
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = Number(trimmed);
  } else {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (numericValue < 40 || numericValue > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (!isValidDateString(reading_date)) {
    return { error: 'Please select a valid date (YYYY-MM-DD).' };
  }

  if (reading_date > getTodayDateString()) {
    return { error: 'Date cannot be in the future.' };
  }

  if (!VALID_SLOTS.includes(slot)) {
    return { error: 'Please select a valid reading slot.' };
  }

  return {
    value: numericValue,
    reading_date,
    slot,
  };
}

/**
 * Check per-day maximum (4) and duplicate (reading_date, slot) constraints.
 * Returns an error message string if violated, otherwise null.
 */
async function checkReadingConstraints({ userId, readingDate, slot, excludeId = null }) {
  const countResult = await query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1
       AND reading_date = $2::date
       AND ($3::int IS NULL OR id <> $3)`,
    [userId, readingDate, excludeId]
  );

  if (countResult.rows[0].count >= 4) {
    return 'You can add only 4 readings per day.';
  }

  const dupResult = await query(
    `SELECT id
     FROM readings
     WHERE user_id = $1
       AND reading_date = $2::date
       AND slot = $3
       AND ($4::int IS NULL OR id <> $4)`,
    [userId, readingDate, slot, excludeId]
  );

  if (dupResult.rowCount > 0) {
    return `You already have an ${slot} reading for this date.`;
  }

  return null;
}

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { date } = req.query;
    const page = parsePositiveInt(req.query.page) ?? 1;
    const rawLimit = parsePositiveInt(req.query.limit) ?? 20;
    const limit = Math.min(100, rawLimit);
    const offset = (page - 1) * limit;

    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (date !== undefined && date !== '') {
      if (!isValidDateString(date)) {
        return res.status(400).json({ message: 'Invalid date format. Expected YYYY-MM-DD.' });
      }
      params.push(date);
      conditions.push(`reading_date = $${params.length}::date`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
      params
    );
    const total = countResult.rows[0].total;
    const totalPages = Math.ceil(total / limit);

    const dataParams = [...params, limit, offset];
    const rowsResult = await query(
      `SELECT ${SELECT_READING_COLUMNS}
       FROM readings
       WHERE ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      dataParams
    );

    return res.status(200).json({
      readings: rowsResult.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  const validated = validateReadingPayload({
    value: req.body?.value,
    reading_date: req.body?.reading_date,
    slot: req.body?.slot,
  });

  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }

  try {
    const constraintError = await checkReadingConstraints({
      userId: req.user.id,
      readingDate: validated.reading_date,
      slot: validated.slot,
    });

    if (constraintError) {
      return res.status(400).json({ message: constraintError });
    }

    const insertResult = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2::date, $3, $4)
       RETURNING ${SELECT_READING_COLUMNS}`,
      [req.user.id, validated.reading_date, validated.slot, validated.value]
    );

    await invalidateUserReports(req.user.id);
    return res.status(201).json({ reading: insertResult.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res
        .status(400)
        .json({ message: `You already have an ${validated.slot} reading for this date.` });
    }
    return next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  const readingId = parsePositiveInt(req.params.id);
  if (!readingId) {
    return res.status(404).json({ message: 'Reading not found.' });
  }

  let resolvedSlot = req.body?.slot;
  try {
    const existingResult = await query(
      `SELECT ${SELECT_READING_COLUMNS}
       FROM readings
       WHERE id = $1 AND user_id = $2`,
      [readingId, req.user.id]
    );

    if (existingResult.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found.' });
    }

    const existing = existingResult.rows[0];
    const validated = validateReadingPayload({
      value: req.body?.value,
      reading_date: req.body?.reading_date !== undefined ? req.body.reading_date : existing.reading_date,
      slot: req.body?.slot !== undefined ? req.body.slot : existing.slot,
    });

    if (validated.error) {
      return res.status(400).json({ message: validated.error });
    }
    resolvedSlot = validated.slot;

    const constraintError = await checkReadingConstraints({
      userId: req.user.id,
      readingDate: validated.reading_date,
      slot: validated.slot,
      excludeId: readingId,
    });

    if (constraintError) {
      return res.status(400).json({ message: constraintError });
    }

    const updateResult = await query(
      `UPDATE readings
       SET reading_date = $1::date,
           slot = $2,
           value = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING ${SELECT_READING_COLUMNS}`,
      [validated.reading_date, validated.slot, validated.value, readingId, req.user.id]
    );

    await invalidateUserReports(req.user.id);
    return res.status(200).json({ reading: updateResult.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res
        .status(400)
        .json({ message: `You already have an ${resolvedSlot} reading for this date.` });
    }
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  const readingId = parsePositiveInt(req.params.id);
  if (!readingId) {
    return res.status(404).json({ message: 'Reading not found.' });
  }

  try {
    const deleteResult = await query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [readingId, req.user.id]
    );

    if (deleteResult.rowCount === 0) {
      return res.status(404).json({ message: 'Reading not found.' });
    }

    await invalidateUserReports(req.user.id);
    return res.status(200).json({ message: 'Reading deleted.', id: deleteResult.rows[0].id });
  } catch (err) {
    return next(err);
  }
});

export default router;
