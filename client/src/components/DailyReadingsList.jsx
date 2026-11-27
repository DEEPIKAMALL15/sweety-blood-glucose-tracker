const ALL_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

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

export default function DailyReadingsList({ readings = [], dateLabel, loading = false }) {
  const bySlot = new Map(readings.map((r) => [r.slot, r]));

  return (
    <section className="rounded-xl bg-white border border-stone-200">
      <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Daily Readings</h2>
          <p className="mt-0.5 text-xs text-stone-500 tabular-nums">
            {dateLabel || 'Selected date'}
          </p>
        </div>
        <span className="text-xs text-stone-500 tabular-nums">
          {readings.length} of 4 slots logged
        </span>
      </div>

      {loading ? (
        <div className="p-6 text-center text-sm text-stone-400">
          Loading daily readings…
        </div>
      ) : (
        <ul className="divide-y divide-stone-100">
          {ALL_SLOTS.map((slot) => {
            const reading = bySlot.get(slot);
            const status = reading ? getValueStatus(reading.value) : null;

            return (
              <li
                key={slot}
                className="px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <span className="text-sm font-medium text-neutral-800">{slot}</span>

                {reading ? (
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${status.tone}`}
                    >
                      {status.label}
                    </span>
                    <span className="text-base font-semibold text-neutral-900 tabular-nums w-24 text-right">
                      {reading.value}{' '}
                      <span className="text-xs font-normal text-stone-500">mg/dl</span>
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-stone-400">Not recorded</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
