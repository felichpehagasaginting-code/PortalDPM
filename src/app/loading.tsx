export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-live="polite"
      className="min-h-[70svh] bg-[var(--kertas)] py-14 text-[var(--tinta)]"
    >
      <span className="sr-only">Memuat halaman…</span>
      <div className="wrap" aria-hidden="true">
        <div className="skeleton h-3 w-40" />
        <div className="skeleton mt-6 h-12 w-3/4 max-w-[560px]" />
        <div className="skeleton mt-4 h-4 w-full max-w-[640px]" />
        <div className="skeleton mt-2 h-4 w-5/6 max-w-[600px]" />
        <div className="mt-12 space-y-5">
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-16 w-full" />
        </div>
      </div>
    </main>
  );
}
