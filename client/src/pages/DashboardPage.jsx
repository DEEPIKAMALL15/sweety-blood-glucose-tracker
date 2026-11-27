import { useCallback, useEffect, useState } from 'react';
import { readingsApi, reportsApi } from '../api/client.js';
import DailyReadingsList from '../components/DailyReadingsList.jsx';
import DateSelector from '../components/DateSelector.jsx';
import GlucoseTrendChart from '../components/GlucoseTrendChart.jsx';
import Navbar from '../components/Navbar.jsx';
import ReadingModal from '../components/ReadingModal.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { getTodayDateString } from '../utils/date.js';

export default function DashboardPage() {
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
