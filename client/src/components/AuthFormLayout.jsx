import { Activity, CalendarCheck2, LineChart, ShieldCheck } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: CalendarCheck2,
    title: 'Four structured daily slots',
    desc: 'Fasting, breakfast, lunch, and dinner logs without timezone drift.',
  },
  {
    icon: LineChart,
    title: 'Month-to-date clarity',
    desc: 'Track trends with target bands and month-over-month deltas.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by default',
    desc: 'Isolated to your account and backed by PostgreSQL.',
  },
];

export default function AuthFormLayout({ title, subtitle, children, footer }) {
  return (
    <main className="min-h-screen bg-[#F6F3EE] flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-5 space-y-5 animate-fade-up">
          <div className="inline-flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-neutral-900 text-white shadow-xs"
            >
              <Activity className="w-4 h-4 text-rose-400" />
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-neutral-900">
                Sweety
              </span>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-stone-500">
                Blood Glucose Logbook
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-[#F4EFE6] p-4 shadow-[0_2px_12px_rgba(23,23,23,0.03)]">
            <div className="flex items-center gap-4">
              <img
                src="/images/auth-wellness.jpg"
                alt="Minimalist botanical and blood glucose pulse illustration"
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-stone-200/80 shrink-0 animate-float-slow"
              />
              <div>
                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-neutral-900 leading-snug">
                  Calm, accurate daily glucose tracking.
                </h2>
                <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                  Spot post-meal patterns and review monthly averages in one quiet place.
                </p>
              </div>
            </div>
          </div>

          <ul className="hidden lg:space-y-3.5 lg:block pt-1">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white border border-stone-200 text-neutral-800 shrink-0">
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">{item.title}</p>
                    <p className="text-xs text-stone-600 leading-relaxed">{item.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div
          className="lg:col-span-7 animate-fade-up"
          style={{ animationDelay: '90ms' }}
        >
          <section className="rounded-2xl bg-white border border-stone-200/90 shadow-[0_6px_24px_rgba(23,23,23,0.05)] p-6 sm:p-8">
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
      </div>
    </main>
  );
}
