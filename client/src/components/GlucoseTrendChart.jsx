import {
  CartesianGrid,
  Line,
  LineChart,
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

function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-xs shadow-sm">
      <p className="font-semibold text-neutral-900 tabular-nums">
        {formatDisplayDate(point.reading_date)}
      </p>
      <p className="mt-0.5 text-stone-600">{point.slot}</p>
      <p className="mt-1 text-sm font-semibold text-neutral-900 tabular-nums">
        {point.value}{' '}
        <span className="text-xs font-normal text-stone-500">mg/dl</span>
      </p>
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
      className="rounded-xl bg-white border border-stone-200 shadow-[0_1px_2px_rgba(23,23,23,0.04)] p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-stone-100">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">
            Month-to-Date Glucose Trend
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
            {dateRangeLabel || 'Current month'}
          </p>
        </div>

        {!loading && points.length > 0 && (
          <div className="flex items-center gap-4 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-xs bg-emerald-100 border border-emerald-200" aria-hidden="true" />
              70–180 mg/dl target
            </span>
            <span className="tabular-nums">
              {points.length} {points.length === 1 ? 'reading' : 'readings'}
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
            <LineChart
              data={points}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <ReferenceArea
                y1={70}
                y2={180}
                fill="#ECFDF5"
                fillOpacity={0.55}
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
              <ReferenceLine
                y={70}
                stroke="#A7F3D0"
                strokeDasharray="4 4"
              />
              <ReferenceLine
                y={180}
                stroke="#A7F3D0"
                strokeDasharray="4 4"
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#171717"
                strokeWidth={2}
                dot={{ r: 3, fill: '#171717', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#E11D48', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
