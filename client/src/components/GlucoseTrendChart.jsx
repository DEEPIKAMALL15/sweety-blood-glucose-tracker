import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate } from '../utils/date.js';

const SHORT_MONTHS = [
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

function formatShortAxisDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [, month, day] = dateStr.split('-').map(Number);
  return `${day} ${SHORT_MONTHS[month - 1]}`;
}

function getDotColor(value) {
  if (value < 70 || value > 180) return '#E11D48';
  if (value > 140) return '#D97706';
  return '#047857';
}

function CustomDot({ cx, cy, payload }) {
  if (cx === undefined || cy === undefined || !payload) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3.5}
      fill={getDotColor(payload.value)}
      stroke="#FFFFFF"
      strokeWidth={1.5}
    />
  );
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0].payload;
  const dotColor = getDotColor(point.value);

  return (
    <div className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs shadow-md">
      <p className="font-semibold text-neutral-900 tabular-nums">
        {formatDisplayDate(point.reading_date)}
      </p>
      <p className="mt-0.5 text-stone-600">{point.slot}</p>
      <div className="mt-1.5 flex items-center gap-1.5">
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
        <span className="text-sm font-bold text-neutral-900 tabular-nums">
          {point.value}{' '}
          <span className="text-xs font-normal text-stone-500">mg/dl</span>
        </span>
      </div>
    </div>
  );
}

export default function GlucoseTrendChart({
  chartData = [],
  dateRangeLabel,
  loading = false,
}) {
  const points = chartData.flatMap((day) =>
    (day.readings || []).map((reading) => ({
      ...reading,
      shortDate: formatShortAxisDate(reading.reading_date),
    }))
  );

  return (
    <section
      aria-label="Month-to-date glucose trend"
      className="rounded-2xl bg-white border border-stone-200/90 shadow-[0_2px_10px_rgba(23,23,23,0.03)] p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-4 border-b border-stone-100">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">
            Month-to-Date Glucose Trend
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
            {dateRangeLabel || 'Current month'}
          </p>
        </div>

        {!loading && points.length > 0 && (
          <div className="flex items-center gap-4 flex-wrap text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-2 rounded-xs bg-emerald-100 border border-emerald-200"
                aria-hidden="true"
              />
              70–180 target
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-700" aria-hidden="true" />
              Normal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-600" aria-hidden="true" />
              Elevated
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-600" aria-hidden="true" />
              High / Low
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-sm text-stone-400">
          Loading trend chart…
        </div>
      ) : points.length === 0 ? (
        <div className="h-52 flex flex-col items-center justify-center text-center px-4">
          <p className="text-sm font-medium text-neutral-800">
            No trend data for this month yet
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Add glucose readings in this month to visualize your trend.
          </p>
        </div>
      ) : (
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={points}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <defs>
                <linearGradient id="sweetyAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#171717" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="#171717" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <ReferenceArea
                y1={70}
                y2={180}
                fill="#ECFDF5"
                fillOpacity={0.6}
              />
              <CartesianGrid stroke="#E7E5E4" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 11, fill: '#78716C' }}
                axisLine={{ stroke: '#D6D3D1' }}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={['dataMin - 15', 'dataMax + 15']}
                tick={{ fontSize: 11, fill: '#78716C' }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={70} stroke="#A7F3D0" strokeDasharray="4 4" />
              <ReferenceLine y={180} stroke="#A7F3D0" strokeDasharray="4 4" />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#171717"
                strokeWidth={2}
                fill="url(#sweetyAreaFill)"
                dot={<CustomDot />}
                activeDot={{ r: 5.5, fill: '#171717', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
