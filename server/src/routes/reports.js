import { Router } from 'express';
import { query } from '../db/index.js';
import authenticate from '../middleware/auth.js';
import { getCachedReport, setCachedReport } from '../cache/redis.js';
import {
  SELECT_READING_COLUMNS,
  SLOT_ORDER_SQL,
  getTodayDateString,
  isValidDateString,
} from '../utils/readingsHelpers.js';

const router = Router();

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad2(num) {
  return String(num).padStart(2, '0');
}

function buildDateBoundaries(selectedDate) {
  const [year, month, day] = selectedDate.split('-').map(Number);
  const monthName = MONTH_NAMES[month - 1];

  const mtdStart = `${year}-${pad2(month)}-01`;
  const mtdEnd = selectedDate;

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthLastDay = new Date(prevYear, prevMonth, 0).getDate();
  const prevMonthName = MONTH_NAMES[prevMonth - 1];

  const prevStart = `${prevYear}-${pad2(prevMonth)}-01`;
  const prevEnd = `${prevYear}-${pad2(prevMonth)}-${pad2(prevMonthLastDay)}`;

  return {
    dailyLabel: `${day} ${monthName} ${year}`,
    mtdStart,
    mtdEnd,
    mtdLabel: `1 ${monthName} – ${day} ${monthName} ${year}`,
    prevStart,
    prevEnd,
    prevLabel: `1 ${prevMonthName} – ${prevMonthLastDay} ${prevMonthName} ${prevYear}`,
  };
}

async function fetchSummaryStats(userId, startDate, endDate) {
  const result = await query(
    `SELECT
       MAX(value)::int AS highest,
       MIN(value)::int AS lowest,
       ROUND(AVG(value), 1)::float AS average,
       COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2::date
       AND reading_date <= $3::date`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];
  return {
    highest: row.highest,
    lowest: row.lowest,
    average: row.count === 0 ? null : row.average,
    count: row.count,
  };
}

async function fetchReadingsInRange(userId, startDate, endDate) {
  const result = await query(
    `SELECT ${SELECT_READING_COLUMNS}
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2::date
       AND reading_date <= $3::date
     ORDER BY reading_date ASC, ${SLOT_ORDER_SQL}`,
    [userId, startDate, endDate]
  );
  return result.rows;
}

async function fetchDailyAveragesInRange(userId, startDate, endDate) {
  const result = await query(
    `SELECT
       TO_CHAR(reading_date, 'YYYY-MM-DD') AS date,
       ROUND(AVG(value), 1)::float AS average,
       MAX(value)::int AS highest,
       MIN(value)::int AS lowest,
       COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2::date
       AND reading_date <= $3::date
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );
  return result.rows;
}

function buildChartData(dailyAverages, readings) {
  const readingsByDate = new Map();
  for (const reading of readings) {
    if (!readingsByDate.has(reading.reading_date)) {
      readingsByDate.set(reading.reading_date, []);
    }
    readingsByDate.get(reading.reading_date).push(reading);
  }

  return dailyAverages.map((dayRow) => ({
    date: dayRow.date,
    average: dayRow.average,
    highest: dayRow.highest,
    lowest: dayRow.lowest,
    count: dayRow.count,
    readings: readingsByDate.get(dayRow.date) || [],
  }));
}

router.use(authenticate);

router.get('/', async (req, res, next) => {
  const rawDate = req.query.date;
  const selectedDate =
    rawDate === undefined || rawDate === '' ? getTodayDateString() : String(rawDate);

  if (!isValidDateString(selectedDate)) {
    return res.status(400).json({ message: 'Invalid date format. Expected YYYY-MM-DD.' });
  }

  try {
    const cached = await getCachedReport(req.user.id, selectedDate);
    if (cached) {
      return res.status(200).json(cached);
    }

    const bounds = buildDateBoundaries(selectedDate);

    const [
      dailyStats,
      dailyReadings,
      mtdStats,
      mtdDailyAverages,
      mtdReadings,
      prevStats,
    ] = await Promise.all([
      fetchSummaryStats(req.user.id, selectedDate, selectedDate),
      fetchReadingsInRange(req.user.id, selectedDate, selectedDate),
      fetchSummaryStats(req.user.id, bounds.mtdStart, bounds.mtdEnd),
      fetchDailyAveragesInRange(req.user.id, bounds.mtdStart, bounds.mtdEnd),
      fetchReadingsInRange(req.user.id, bounds.mtdStart, bounds.mtdEnd),
      fetchSummaryStats(req.user.id, bounds.prevStart, bounds.prevEnd),
    ]);

    const payload = {
      selectedDate,
      daily: {
        dateRangeLabel: bounds.dailyLabel,
        ...dailyStats,
        readings: dailyReadings,
      },
      monthToDate: {
        dateRangeLabel: bounds.mtdLabel,
        ...mtdStats,
        chartData: buildChartData(mtdDailyAverages, mtdReadings),
      },
      previousMonth: {
        dateRangeLabel: bounds.prevLabel,
        ...prevStats,
      },
    };

    await setCachedReport(req.user.id, selectedDate, payload);
    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
});

export default router;
