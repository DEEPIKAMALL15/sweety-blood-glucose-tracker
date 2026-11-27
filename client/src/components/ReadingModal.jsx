import { useEffect, useState } from 'react';
import { Coffee, Moon, Sun, Sunrise, X } from 'lucide-react';
import { readingsApi } from '../api/client.js';
import { getTodayDateString } from '../utils/date.js';

export const READING_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const SLOT_ICONS = {
  'Morning (fasting)': Sunrise,
  'After breakfast': Coffee,
  'After lunch': Sun,
  'After dinner': Moon,
};

function getDefaultSlot(existingReadings) {
  const used = new Set(existingReadings.map((r) => r.slot));
  return READING_SLOTS.find((slot) => !used.has(slot)) || READING_SLOTS[0];
}

function validateForm({ value, reading_date, slot, dateReadings, editingId }) {
  const trimmedValue = String(value ?? '').trim();
  if (trimmedValue === '') {
    return 'Please enter a glucose value.';
  }

  if (!/^-?\d+$/.test(trimmedValue)) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  const numericValue = Number(trimmedValue);
  if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!reading_date || !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
    return 'Please select a valid date (YYYY-MM-DD).';
  }

  if (reading_date > getTodayDateString()) {
    return 'Date cannot be in the future.';
  }

  if (!READING_SLOTS.includes(slot)) {
    return 'Please select a valid reading slot.';
  }

  if (Array.isArray(dateReadings)) {
    const others = dateReadings.filter((r) => r.id !== editingId);
    if (others.length >= 4) {
      return 'You can add only 4 readings per day.';
    }
    if (others.some((r) => r.slot === slot)) {
      return `You already have an ${slot} reading for this date.`;
    }
  }

  return null;
}

export default function ReadingModal({
  isOpen,
  selectedDate,
  selectedDateReadings = [],
  editingReading = null,
  onClose,
  onSuccess,
}) {
  const isEditing = Boolean(editingReading);

  const [readingDate, setReadingDate] = useState(selectedDate);
  const [slot, setSlot] = useState(READING_SLOTS[0]);
  const [value, setValue] = useState('');
  const [dateReadings, setDateReadings] = useState(selectedDateReadings);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingReading) {
      setReadingDate(editingReading.reading_date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
    } else {
      setReadingDate(selectedDate);
      setSlot(getDefaultSlot(selectedDateReadings));
      setValue('');
    }
    setErrorMessage('');
  }, [isOpen, editingReading, selectedDate, selectedDateReadings]);

  useEffect(() => {
    if (!isOpen) return;

    if (readingDate === selectedDate) {
      setDateReadings(selectedDateReadings);
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(readingDate)) {
      setDateReadings(null);
      return;
    }

    let active = true;
    readingsApi
      .getReadings({ date: readingDate, limit: 10 })
      .then((data) => {
        if (active) setDateReadings(data.readings || []);
      })
      .catch(() => {
        if (active) setDateReadings(null);
      });

    return () => {
      active = false;
    };
  }, [isOpen, readingDate, selectedDate, selectedDateReadings]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const loggedSlots = new Set(
    (dateReadings || [])
      .filter((r) => r.id !== editingReading?.id)
      .map((r) => r.slot)
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    const clientError = validateForm({
      value,
      reading_date: readingDate,
      slot,
      dateReadings,
      editingId: editingReading?.id ?? null,
    });

    if (clientError) {
      setErrorMessage(clientError);
      return;
    }

    const payload = {
      reading_date: readingDate,
      slot,
      value: Number(String(value).trim()),
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await readingsApi.updateReading(editingReading.id, payload);
      } else {
        await readingsApi.createReading(payload);
      }
      await onSuccess(readingDate);
    } catch (err) {
      const serverMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Unable to save reading. Please try again.';
      setErrorMessage(serverMsg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/45 backdrop-blur-xs px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-xl p-6 animate-modal-pop">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div>
            <h2
              id="reading-modal-title"
              className="text-base font-semibold text-neutral-900"
            >
              {isEditing ? 'Edit Glucose Reading' : 'Log Glucose Reading'}
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Record a reading between 40 and 600 mg/dl.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-neutral-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="reading-date-input"
              className="block text-sm font-medium text-neutral-800"
            >
              Date
            </label>
            <input
              id="reading-date-input"
              type="date"
              value={readingDate}
              onChange={(e) => setReadingDate(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 tabular-nums focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-neutral-800">
              Time Slot
            </span>
            <div
              role="radiogroup"
              aria-label="Time Slot"
              className="mt-1.5 grid grid-cols-2 gap-2"
            >
              {READING_SLOTS.map((option) => {
                const Icon = SLOT_ICONS[option] || Sun;
                const isSelected = slot === option;
                const isAlreadyLogged = loggedSlots.has(option);

                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSlot(option)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer ${
                      isSelected
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-stone-200 bg-[#FAF8F5] text-neutral-800 hover:border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Icon
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-rose-300' : 'text-stone-500'
                        }`}
                        aria-hidden="true"
                      />
                      {isAlreadyLogged && (
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            isSelected
                              ? 'bg-white/15 text-stone-200'
                              : 'bg-stone-200/80 text-stone-600'
                          }`}
                        >
                          Logged
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-medium leading-tight">
                      {option}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="reading-value-input"
              className="block text-sm font-medium text-neutral-800"
            >
              Glucose Value
            </label>
            <div className="relative mt-1.5">
              <input
                id="reading-value-input"
                type="number"
                step="any"
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g. 115"
                className="block w-full rounded-xl border border-stone-300 bg-white pl-3.5 pr-16 py-2.5 text-sm font-medium text-neutral-900 tabular-nums placeholder:font-normal placeholder:text-stone-400 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-500">
                mg/dl
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-stone-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Saving…'
                : isEditing
                  ? 'Save Changes'
                  : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
