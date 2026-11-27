import { ArrowDownRight, ArrowUpRight, Hash } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber.jsx';

function getAverageIndicator(avg) {
  if (avg === null || avg === undefined) return null;
  if (avg < 70) {
    return {
      label: 'Low',
      badge: 'text-rose-700 bg-rose-50 border-rose-200',
      dot: 'bg-rose-600',
    };
  }
  if (avg <= 140) {
    return {
      label: 'In range',
      badge: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      dot: 'bg-emerald-600',
    };
  }
  if (avg <= 180) {
    return {
      label: 'Elevated',
      badge: 'text-amber-800 bg-amber-50 border-amber-200',
      dot: 'bg-amber-600',
    };
  }
  return {
    label: 'High',
    badge: 'text-rose-700 bg-rose-50 border-rose-200',
    dot: 'bg-rose-600',
  };
}

export default function ReportCard({
  title,
  report,
  loading = false,
  comparisonDelta = null,
  delayMs = 0,
}) {
  const count = report?.count ?? 0;
  const isEmpty = !loading && count === 0;
  const avgIndicator = !loading ? getAverageIndicator(report?.average) : null;

  return (
    <article
      style={{ animationDelay: `${delayMs}ms` }}
      className="rounded-2xl bg-white border border-stone-200/90 shadow-[0_2px_10px_rgba(23,23,23,0.03)] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(23,23,23,0.06)] transition-all duration-200 p-5 flex flex-col justify-between animate-fade-up"
    >
      <div>
        <div className="flex items-start justify-between gap-2 pb-3.5 border-b border-stone-100">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
            <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
              {report?.dateRangeLabel || '—'}
            </p>
          </div>
          {avgIndicator && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${avgIndicator.badge}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${avgIndicator.dot}`}
                aria-hidden="true"
              />
              {avgIndicator.label}
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-10 text-center">
            <p className="text-sm text-stone-400">Loading report…</p>
          </div>
        ) : isEmpty ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-neutral-700">No readings yet</p>
            <p className="mt-1 text-xs text-stone-500">
              No glucose entries recorded for this period.
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <div className="pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Average
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2 flex-wrap">
                <p className="text-3xl sm:text-[34px] font-bold tracking-tight text-neutral-900 tabular-nums leading-none">
                  <AnimatedNumber value={report.average} decimals={1} />
                  <span className="ml-1.5 text-xs font-medium text-stone-500">
                    mg/dl
                  </span>
                </p>

                {comparisonDelta !== null && comparisonDelta !== 0 && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                      comparisonDelta < 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {comparisonDelta < 0 ? (
                      <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {Math.abs(comparisonDelta).toFixed(1)} vs prev month
                  </span>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#FAF8F5] border border-stone-200/70 px-3 py-2.5">
                <dt className="flex items-center gap-1 text-[11px] text-stone-500">
                  <ArrowUpRight className="w-3 h-3 text-stone-400" aria-hidden="true" />
                  Highest
                </dt>
                <dd className="mt-1 text-sm font-semibold text-neutral-900 tabular-nums">
                  <AnimatedNumber value={report.highest} decimals={0} />
                  {report.highest !== null && (
                    <span className="ml-0.5 text-[10px] font-normal text-stone-500">
                      mg/dl
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] border border-stone-200/70 px-3 py-2.5">
                <dt className="flex items-center gap-1 text-[11px] text-stone-500">
                  <ArrowDownRight className="w-3 h-3 text-stone-400" aria-hidden="true" />
                  Lowest
                </dt>
                <dd className="mt-1 text-sm font-semibold text-neutral-900 tabular-nums">
                  <AnimatedNumber value={report.lowest} decimals={0} />
                  {report.lowest !== null && (
                    <span className="ml-0.5 text-[10px] font-normal text-stone-500">
                      mg/dl
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] border border-stone-200/70 px-3 py-2.5">
                <dt className="flex items-center gap-1 text-[11px] text-stone-500">
                  <Hash className="w-3 h-3 text-stone-400" aria-hidden="true" />
                  Count
                </dt>
                <dd className="mt-1 text-sm font-semibold text-neutral-900 tabular-nums">
                  <AnimatedNumber value={count} decimals={0} />
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </article>
  );
}
