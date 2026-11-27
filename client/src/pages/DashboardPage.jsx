import { useCallback, useEffect, useState } from 'react';
import { reportsApi } from '../api/client.js';
import DailyReadingsList from '../components/DailyReadingsList.jsx';
import DateSelector from '../components/DateSelector.jsx';
import Navbar from '../components/Navbar.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { getTodayDateString } from '../utils/date.js';

export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async (date) => {
    setLoading(true);
    setError('');
    try {
      const data = await reportsApi.getReports(date);
      setReports(data);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to load glucose reports.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-neutral-900">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <DateSelector selectedDate={selectedDate} onChange={setSelectedDate} />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-4 text-sm text-rose-800"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => loadReports(selectedDate)}
              className="rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-medium text-rose-800 hover:bg-rose-100 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <section
          aria-label="Summary reports"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <ReportCard
            title="Daily Report"
            report={reports?.daily}
            loading={loading}
          />
          <ReportCard
            title="Month-to-Date Report"
            report={reports?.monthToDate}
            loading={loading}
          />
          <ReportCard
            title="Previous Month Report"
            report={reports?.previousMonth}
            loading={loading}
          />
        </section>

        <DailyReadingsList
          readings={reports?.daily?.readings || []}
          dateLabel={reports?.daily?.dateRangeLabel}
          loading={loading}
        />
      </main>
    </div>
  );
}
