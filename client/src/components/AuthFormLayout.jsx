import { Activity } from 'lucide-react';

export default function AuthFormLayout({ title, subtitle, children, footer }) {
  return (
    <main className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6 flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-neutral-900 text-white"
          >
            <Activity className="w-4 h-4 text-rose-400" />
          </span>
          <div>
            <span className="text-lg font-semibold tracking-tight text-neutral-900">
              Sweety
            </span>
            <span className="ml-2 text-xs text-stone-500">Blood Glucose Log</span>
          </div>
        </div>

        <section className="rounded-xl bg-white border border-stone-200 shadow-[0_1px_2px_rgba(23,23,23,0.04)] p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-neutral-900 tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-stone-600">{subtitle}</p>
          )}

          <div className="mt-6">{children}</div>
        </section>

        {footer && (
          <div className="mt-4 text-center text-sm text-stone-600">{footer}</div>
        )}
      </div>
    </main>
  );
}
