import { Pencil, Plus, Trash2 } from 'lucide-react';

function getValueStatus(value) {
  if (value < 70) {
    return { label: 'Low', tone: 'text-rose-700 bg-rose-50 border-rose-200' };
  }
  if (value <= 140) {
    return { label: 'Normal', tone: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
  }
  if (value <= 180) {
    return { label: 'Elevated', tone: 'text-amber-800 bg-amber-50 border-amber-200' };
  }
  return { label: 'High', tone: 'text-rose-700 bg-rose-50 border-rose-200' };
}

export default function DailyReadingsList({
  readings = [],
  dateLabel,
  loading = false,
  deletingId = null,
  onAddClick,
  onEditClick,
  onDeleteClick,
}) {
  const isAtDailyLimit = readings.length >= 4;

  return (
    <section className="rounded-xl bg-white border border-stone-200 shadow-[0_1px_2px_rgba(23,23,23,0.04)] overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-neutral-900">Daily Readings</h2>
            <div className="flex items-center gap-1" aria-label={`${readings.length} of 4 daily slots logged`}>
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    idx < readings.length ? 'bg-neutral-900' : 'bg-stone-200'
                  }`}
                />
              ))}
              <span className="ml-1 text-xs text-stone-500 tabular-nums">
                {readings.length}/4
              </span>
            </div>
          </div>
          <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
            {dateLabel || 'Selected date'}
            {isAtDailyLimit && (
              <span className="ml-2 text-amber-800 font-medium">
                · Daily limit of 4 readings reached
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddClick}
          disabled={loading || isAtDailyLimit}
          title={
            isAtDailyLimit
              ? 'You can add only 4 readings per day.'
              : 'Add a glucose reading'
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-neutral-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Reading</span>
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-stone-400">
          Loading daily readings…
        </div>
      ) : readings.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-sm font-medium text-neutral-800">
            No readings recorded for this date
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Log your morning fasting or post-meal glucose value using + Add Reading.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-stone-100">
          {readings.map((reading) => {
            const status = getValueStatus(reading.value);
            const isDeleting = deletingId === reading.id;

            return (
              <li
                key={reading.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-stone-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="inline-block rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-neutral-800">
                    {reading.slot}
                  </span>
                  <span
                    className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${status.tone}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="text-base font-semibold text-neutral-900 tabular-nums">
                    {reading.value}{' '}
                    <span className="text-xs font-normal text-stone-500">mg/dl</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditClick(reading)}
                      disabled={isDeleting}
                      aria-label={`Edit ${reading.slot} reading`}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 hover:bg-stone-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 disabled:opacity-50 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteClick(reading)}
                      disabled={isDeleting}
                      aria-label={`Delete ${reading.slot} reading`}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isDeleting ? 'Deleting…' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
