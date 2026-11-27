export default function ReportCard({ title, report, loading = false }) {
  const count = report?.count ?? 0;
  const isEmpty = !loading && count === 0;

  return (
    <article className="rounded-xl bg-white border border-stone-200 p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-100">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
            <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
              {report?.dateRangeLabel || '—'}
            </p>
          </div>
          {!loading && (
            <span className="text-xs font-medium text-stone-500 tabular-nums">
              {count} {count === 1 ? 'reading' : 'readings'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-8 text-center">
            <p className="text-sm text-stone-400">Loading report…</p>
          </div>
        ) : isEmpty ? (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-neutral-700">No readings yet</p>
            <p className="mt-1 text-xs text-stone-500">
              No glucose entries recorded for this period.
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <div className="pb-4 border-b border-stone-100">
              <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                Average
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-neutral-900 tabular-nums">
                {report.average !== null ? report.average : '—'}
                <span className="ml-1.5 text-sm font-normal text-stone-500">mg/dl</span>
              </p>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-3">
              <div>
                <dt className="text-xs text-stone-500">Highest</dt>
                <dd className="mt-0.5 text-base font-semibold text-neutral-900 tabular-nums">
                  {report.highest ?? '—'}
                  {report.highest !== null && (
                    <span className="ml-0.5 text-[11px] font-normal text-stone-500">
                      mg/dl
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Lowest</dt>
                <dd className="mt-0.5 text-base font-semibold text-neutral-900 tabular-nums">
                  {report.lowest ?? '—'}
                  {report.lowest !== null && (
                    <span className="ml-0.5 text-[11px] font-normal text-stone-500">
                      mg/dl
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Count</dt>
                <dd className="mt-0.5 text-base font-semibold text-neutral-900 tabular-nums">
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
