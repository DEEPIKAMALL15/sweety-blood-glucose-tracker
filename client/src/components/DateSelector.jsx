import { Calendar } from 'lucide-react';
import { formatDisplayDate, getTodayDateString } from '../utils/date.js';

export default function DateSelector({ selectedDate, onChange }) {
  const today = getTodayDateString();
  const isToday = selectedDate === today;

  return (
    <section
      aria-label="Selected date filter"
      className="rounded-xl bg-white border border-stone-200 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      <div>
        <label
          htmlFor="selected-date-input"
          className="block text-xs font-medium uppercase tracking-wider text-stone-500"
        >
          Selected Date
        </label>
        <p className="mt-0.5 text-base font-semibold text-neutral-900 tabular-nums">
          {formatDisplayDate(selectedDate)}
          {isToday && (
            <span className="ml-2 inline-block rounded border border-stone-300 bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700 align-middle">
              Today
            </span>
          )}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative flex items-center">
          <Calendar
            className="w-4 h-4 text-stone-400 pointer-events-none absolute left-3"
            aria-hidden="true"
          />
          <input
            id="selected-date-input"
            type="date"
            value={selectedDate}
            max={today}
            onChange={(e) => {
              if (e.target.value) {
                onChange(e.target.value);
              }
            }}
            className="rounded-lg border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm font-medium text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>

        {!isToday && (
          <button
            type="button"
            onClick={() => onChange(today)}
            className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer"
          >
            Today
          </button>
        )}
      </div>
    </section>
  );
}
