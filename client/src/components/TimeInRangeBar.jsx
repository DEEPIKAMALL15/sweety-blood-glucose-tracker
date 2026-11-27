export default function TimeInRangeBar({
  chartData = [],
  dateRangeLabel,
  loading = false,
}) {
  const readings = chartData.flatMap((day) => day.readings || []);
  const total = readings.length;

  let normal = 0;
  let elevated = 0;
  let outOfRange = 0;

  for (const r of readings) {
    if (r.value >= 70 && r.value <= 140) {
      normal += 1;
    } else if (r.value > 140 && r.value <= 180) {
      elevated += 1;
    } else {
      outOfRange += 1;
    }
  }

  const pct = (count) => (total > 0 ? Math.round((count / total) * 100) : 0);
  const normalPct = pct(normal);
  const elevatedPct = pct(elevated);
  const outPct = total > 0 ? Math.max(0, 100 - normalPct - elevatedPct) : 0;

  if (loading || total === 0) {
    return null;
  }

  return (
    <section
      aria-label="Month-to-date time in range breakdown"
      className="rounded-2xl bg-white border border-stone-200/90 shadow-[0_2px_10px_rgba(23,23,23,0.03)] p-5 animate-fade-up"
      style={{ animationDelay: '180ms' }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">
            Time-in-Range Distribution
          </h2>
          <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
            {dateRangeLabel} · {total} {total === 1 ? 'reading' : 'readings'}
          </p>
        </div>

        <div className="flex items-center gap-4 flex-wrap text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 tabular-nums">
            <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
            Normal {normalPct}% ({normal})
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-800 tabular-nums">
            <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
            Elevated {elevatedPct}% ({elevated})
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 tabular-nums">
            <span className="w-2 h-2 rounded-full bg-rose-600" aria-hidden="true" />
            High / Low {outPct}% ({outOfRange})
          </span>
        </div>
      </div>

      <div className="mt-3.5 h-3 w-full rounded-full bg-stone-100 overflow-hidden flex gap-0.5 p-0.5">
        {normal > 0 && (
          <div
            style={{ width: `${(normal / total) * 100}%` }}
            className="h-full rounded-full bg-emerald-600 transition-all duration-700 ease-out"
            title={`Normal (70–140 mg/dl): ${normalPct}%`}
          />
        )}
        {elevated > 0 && (
          <div
            style={{ width: `${(elevated / total) * 100}%` }}
            className="h-full rounded-full bg-amber-500 transition-all duration-700 ease-out"
            title={`Elevated (141–180 mg/dl): ${elevatedPct}%`}
          />
        )}
        {outOfRange > 0 && (
          <div
            style={{ width: `${(outOfRange / total) * 100}%` }}
            className="h-full rounded-full bg-rose-600 transition-all duration-700 ease-out"
            title={`High / Low (<70 or >180 mg/dl): ${outPct}%`}
          />
        )}
      </div>
    </section>
  );
}
