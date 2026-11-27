import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDisplayDate, getTodayDateString } from '../utils/date.js';

function shiftDate(dateStr, deltaDays) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const next = new Date(year, month - 1, day + deltaDays);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, '0');
  const d = String(next.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DateSelector({ selectedDate, onChange }) {
  const today = getTodayDateString();
  const isToday = selectedDate >= today;

  return (
    <section
      aria-label="Selected date filter"
      className="rounded-xl bg-white border border-stone-200 shadow-[0_1px_2px_rgba(23,23,23,0.04)] px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5"
    >
      <div>
        <label
          htmlFor="selected-date-input"
          className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500"
        >
          Selected Date
        </label>
        <div className="mt-0.5 flex items-center gap-2">
          <p className="text-lg font-semibold text-neutral-900 tabular-nums tracking-tight">
            {formatDisplayDate(selectedDate)}
          </p>
          {selectedDate === today && (
            <span className="inline-block rounded-md border border-stone-200 bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
              Today
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="inline-flex items-center rounded-lg border border-stone-300 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => onChange(shiftDate(selectedDate, -1))}
            aria-label="Previous day"
            className="p-2 text-stone-600 hover:bg-stone-100 hover:text-neutral-900 transition-colors border-r border-stone-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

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
              className="bg-transparent pl-9 pr-3 py-1.5 text-sm font-medium text-neutral-900 tabular-nums focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => onChange(shiftDate(selectedDate, 1))}
            disabled={isToday}
            aria-label="Next day"
            className="p-2 text-stone-600 hover:bg-stone-100 hover:text-neutral-900 transition-colors border-l border-stone-200 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {selectedDate !== today && (
          <button
            type="button"
            onClick={() => onChange(today)}
            className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-neutral-800 hover:bg-stone-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer"
          >
            Jump to Today
          </button>
        )}
      </div>
    </section>
  );
}
