export default function AuthFormLayout({ title, subtitle, children, footer }) {
  return (
    <main className="min-h-screen bg-[#FAF8F5] flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-6 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block w-2.5 h-2.5 rounded-full bg-rose-600"
          />
          <span className="text-lg font-semibold tracking-tight text-neutral-900">
            Sweety
          </span>
        </div>

        <section className="rounded-xl bg-white border border-stone-200 p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-neutral-900">{title}</h1>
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
