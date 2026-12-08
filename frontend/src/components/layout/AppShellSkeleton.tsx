/**
 * AppShellSkeleton
 * Matte loading skeleton matching the top floating pill bar AdminLayout + Bento grid.
 * Used during authentication session checks and workspace loading to eliminate layout shift.
 */
export function AppShellSkeleton() {
  return (
    <div
      className="min-h-[100dvh] bg-[#050608] text-ink animate-pulse"
      aria-label="Loading application"
      role="status"
    >
      {/* Top Bar Skeleton matching AdminHeader */}
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#050608]">
        <div className="mx-auto flex h-[74px] w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-white/[0.06]" />
            <div className="h-4 w-32 rounded bg-white/[0.06]" />
          </div>

          <div className="hidden xl:flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-[#0c0e13] p-1">
            <div className="h-8 w-24 rounded-full bg-white/15" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 w-20 rounded-full bg-white/[0.05]" />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="h-9 w-28 rounded-full bg-white/[0.06]" />
            <div className="size-9 rounded-full bg-white/[0.06]" />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Top Stat Cards Skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-white/[0.08] bg-[#0d0f14] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 rounded bg-white/[0.07]" />
                <div className="size-8 rounded-full bg-white/[0.06]" />
              </div>
              <div className="h-8 w-28 rounded-lg bg-white/[0.08]" />
              <div className="h-2.5 w-20 rounded bg-white/[0.05]" />
            </div>
          ))}
        </div>

        {/* Main Content Block / Bento Charts Skeleton */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#0d0f14] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
              <div className="h-4 w-40 rounded bg-white/[0.07]" />
              <div className="h-8 w-28 rounded-full bg-white/[0.06]" />
            </div>
            <div className="h-56 w-full rounded-xl bg-white/[0.03]" />
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#0d0f14] p-6 space-y-4">
            <div className="h-4 w-32 rounded bg-white/[0.07]" />
            <div className="space-y-3 pt-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-b border-white/[0.05] last:border-b-0"
                >
                  <div className="h-3.5 w-32 rounded bg-white/[0.06]" />
                  <div className="h-5 w-16 rounded-full bg-white/[0.06]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

