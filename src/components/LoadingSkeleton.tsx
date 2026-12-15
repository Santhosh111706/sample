export function LoadingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 pt-6 pb-16 flex flex-col gap-6 animate-pulse">
      {/* Hero skeleton */}
      <div className="atmo-glass rounded-3xl p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="h-8 w-56 rounded-xl bg-white/10" />
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 rounded-2xl bg-white/10" />
            <div className="h-20 w-36 rounded-2xl bg-white/10" />
          </div>
          <div className="h-4 w-72 rounded-lg bg-white/8" />
        </div>
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="col-span-2 h-28 rounded-2xl bg-white/8" />
          <div className="h-20 rounded-2xl bg-white/8" />
          <div className="h-20 rounded-2xl bg-white/8" />
        </div>
      </div>

      {/* Hourly chart skeleton */}
      <div className="atmo-glass rounded-3xl p-6 h-80 flex flex-col justify-between">
        <div className="h-7 w-64 rounded-xl bg-white/10" />
        <div className="h-44 w-full rounded-2xl bg-white/8" />
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="h-20 w-20 shrink-0 rounded-2xl bg-white/8" />
          ))}
        </div>
      </div>
    </div>
  );
}
