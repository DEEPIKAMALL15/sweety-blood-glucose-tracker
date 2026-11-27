import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { readingsApi, reportsApi } from '../api/client.js';
import DailyReadingsList from '../components/DailyReadingsList.jsx';
import DateSelector from '../components/DateSelector.jsx';
import GlucoseTrendChart from '../components/GlucoseTrendChart.jsx';
import Navbar from '../components/Navbar.jsx';
import ReadingModal from '../components/ReadingModal.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getTodayDateString } from '../utils/date.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString());
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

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

  function handleOpenAdd() {
    setEditingReading(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(reading) {
    setEditingReading(reading);
    setIsModalOpen(true);
  }

  function handleCloseModal() {
    setIsModalOpen(false);
    setEditingReading(null);
  }

  async function handleModalSuccess() {
    setIsModalOpen(false);
    setEditingReading(null);
    await loadReports(selectedDate);
  }

  async function handleDelete(reading) {
    setDeletingId(reading.id);
    setError('');
    try {
      await readingsApi.deleteReading(reading.id);
      await loadReports(selectedDate);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to delete reading.';
      setError(msg);
    } finally {
      setDeletingId(null);
    }
  }

  const dailyReadings = reports?.daily?.readings || [];
  const isAtDailyLimit = dailyReadings.length >= 4;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  const mtdAvg = reports?.monthToDate?.average;
  const prevAvg = reports?.previousMonth?.average;
  const mtdComparisonDelta =
    typeof mtdAvg === 'number' && typeof prevAvg === 'number'
      ? Number((mtdAvg - prevAvg).toFixed(1))
      : null;

  return (
    <div className="min-h-screen bg-[#F6F3EE] text-neutral-900">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              Glucose Overview
            </h1>
            <p className="mt-0.5 text-sm text-stone-600">
              Welcome back, {firstName}. Target range is{' '}
              <span className="font-medium text-neutral-800">70–140 mg/dl</span>{' '}
              normal,{' '}
              <span className="font-medium text-neutral-800">141–180 mg/dl</span>{' '}
              elevated.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            disabled={loading || isAtDailyLimit}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Log Reading</span>
          </button>
        </div>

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
              className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-medium text-rose-800 hover:bg-rose-100 cursor-pointer"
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
            comparisonDelta={mtdComparisonDelta}
          />
          <ReportCard
            title="Previous Month Report"
            report={reports?.previousMonth}
            loading={loading}
          />
        </section>

        <GlucoseTrendChart
          chartData={reports?.monthToDate?.chartData || []}
          dateRangeLabel={reports?.monthToDate?.dateRangeLabel}
          loading={loading}
        />

        <DailyReadingsList
          readings={dailyReadings}
          dateLabel={reports?.daily?.dateRangeLabel}
          loading={loading}
          deletingId={deletingId}
          onAddClick={handleOpenAdd}
          onEditClick={handleOpenEdit}
          onDeleteClick={handleDelete}
        />
      </main>

      <ReadingModal
        isOpen={isModalOpen}
        selectedDate={selectedDate}
        selectedDateReadings={dailyReadings}
        editingReading={editingReading}
        onClose={handleCloseModal}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}
