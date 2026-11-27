function getAverageIndicator(avg) {
  if (avg === null || avg === undefined) return null;
  if (avg < 70) return { label: 'Low', dot: 'bg-rose-600', text: 'text-rose-700' };
  if (avg <= 140) return { label: 'In range', dot: 'bg-emerald-600', text: 'text-emerald-800' };
  if (avg <= 180) return { label: 'Elevated', dot: 'bg-amber-600', text: 'text-amber-800' };
  return { label: 'High', dot: 'bg-rose-600', text: 'text-rose-700' };
}

export default function ReportCard({ title, report, loading = false }) {
  const count = report?.count ?? 0;
  const isEmpty = !loading && count === 0;
  const avgIndicator = !loading ? getAverageIndicator(report?.average) : null;

  return (
    <article className="rounded-xl bg-white border border-stone-200 shadow-[0_1px_2px_rgba(23,23,23,0.04)] p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-100">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
            <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
              {report?.dateRangeLabel || '—'}
            </p>
          </div>
          {!loading && (
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 tabular-nums">
              {count} {count === 1 ? 'reading' : 'readings'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-9 text-center">
            <p className="text-sm text-stone-400">Loading report…</p>
          </div>
        ) : isEmpty ? (
          <div className="py-9 text-center">
            <p className="text-sm font-medium text-neutral-700">No readings yet</p>
            <p className="mt-1 text-xs text-stone-500">
              No glucose entries recorded for this period.
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-end justify-between gap-2 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Average
                </p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-neutral-900 tabular-nums">
                  {report.average !== null ? report.average : '—'}
                  <span className="ml-1.5 text-sm font-normal text-stone-500">
                    mg/dl
                  </span>
                </p>
              </div>
              {avgIndicator && (
                <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${avgIndicator.text}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${avgIndicator.dot}`} aria-hidden="true" />
                  {avgIndicator.label}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-stone-50 border border-stone-100 px-3 py-2">
                <dt className="text-[11px] text-stone-500">Highest</dt>
                <dd className="mt-0.5 text-sm font-semibold text-neutral-900 tabular-nums">
                  {report.highest ?? '—'}
                  {report.highest !== null && (
                    <span className="ml-0.5 text-[10px] font-normal text-stone-500">
                      mg/dl
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-lg bg-stone-50 border border-stone-100 px-3 py-2">
                <dt className="text-[11px] text-stone-500">Lowest</dt>
                <dd className="mt-0.5 text-sm font-semibold text-neutral-900 tabular-nums">
                  {report.lowest ?? '—'}
                  {report.lowest !== null && (
                    <span className="ml-0.5 text-[10px] font-normal text-stone-500">
                      mg/dl
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-lg bg-stone-50 border border-stone-100 px-3 py-2">
                <dt className="text-[11px] text-stone-500">Count</dt>
                <dd className="mt-0.5 text-sm font-semibold text-neutral-900 tabular-nums">
                  {count}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </article>
  );
}
