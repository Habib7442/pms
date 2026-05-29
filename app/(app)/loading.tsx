import { Loader2 } from "lucide-react";

/**
 * Premium Midnight-Violet Route Loading Fallback Skeleton.
 * Provides a shimmery animated layout during server data fetches and transitions.
 */
export default function Loading() {
  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100 animate-pulse">
      {/* Sticky Top Header Skeleton */}
      <header className="h-20 border-b border-[#151f33] bg-[#070b12] flex items-center">
        <div className="max-w-7xl w-full mx-auto px-8 py-[13px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Page title placeholder */}
            <div className="h-6 w-32 bg-[#121c30] rounded-md"></div>
            {/* Role tag placeholder */}
            <div className="h-5 w-24 bg-[#121c30] rounded-full"></div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end gap-1.5">
              {/* User name placeholder */}
              <div className="h-3 w-20 bg-[#121c30] rounded-md"></div>
              {/* Role description placeholder */}
              <div className="h-2.5 w-12 bg-[#121c30] rounded-md"></div>
            </div>
            {/* User Button Avatar placeholder */}
            <div className="h-9 w-9 bg-[#121c30] rounded-full border border-[#151f33]"></div>
          </div>
        </div>
      </header>

      {/* Main Panel Content Skeleton */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8">
        
        {/* Actions Bar Placeholder */}
        <div className="flex justify-between items-center pb-2">
          <div className="h-8 w-48 bg-[#121c30] rounded-md"></div>
          <div className="h-10 w-36 bg-[#121c30] rounded-xl"></div>
        </div>

        {/* Metrics Grid Skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div className="h-4 w-24 bg-[#121c30] rounded-md"></div>
                <div className="h-7 w-7 bg-[#121c30] rounded-lg"></div>
              </div>
              <div className="h-8 w-16 bg-[#121c30] rounded-md"></div>
              <div className="h-3.5 w-3/4 bg-[#121c30] rounded-md"></div>
            </div>
          ))}
        </div>

        {/* Large Layout Card Skeleton */}
        <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-6">
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div 
                key={n} 
                className="flex justify-between items-center p-4 border border-[#151f33]/40 rounded-xl bg-[#0b1220]/20"
              >
                <div className="flex items-center gap-4 w-2/3">
                  <div className="h-10 w-10 bg-[#121c30] rounded-xl flex-shrink-0"></div>
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-1/3 bg-[#121c30] rounded-md"></div>
                    <div className="h-3 w-1/2 bg-[#121c30] rounded-md"></div>
                  </div>
                </div>
                <div className="h-8 w-24 bg-[#121c30] rounded-lg"></div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Floating loader element for visual cue */}
        <div className="flex items-center justify-center gap-2 text-zinc-500 text-xs py-4 font-mono">
          <Loader2 className="h-4 w-4 animate-spin text-[#8b5cf6]" />
          <span>Synchronizing with clinic records...</span>
        </div>

      </main>
    </div>
  );
}
