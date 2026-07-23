"use client";

import { useCallback, useMemo, useState, useRef, useEffect, memo } from "react";
import { useEngineStore, PATTERN_LABELS } from "@/store/engine";
import { DEFAULT_KIT } from "@/lib/sounds";

/**
 * Pattern Matrix — Ableton-style clip launcher
 *
 * An 8×8 grid where each row is a track and each column is a pattern.
 * Click any cell to launch that pattern on that track (pattern switching
 * with per-track awareness). The matrix gives a bird's-eye view of the
 * entire song and allows live jamming across patterns.
 */

interface PatternCellProps {
  tIdx: number;
  pIdx: number;
  trackColor: string;
  trackName: string;
  isInChain: boolean;
  onClick: (trackIdx: number, patternIdx: number) => void;
}

const PatternCell = memo(function PatternCell({
  tIdx,
  pIdx,
  trackColor,
  trackName,
  isInChain,
  onClick,
}: PatternCellProps) {
  // Granular subscription to the steps of this specific track/pattern
  const steps = useEngineStore((s) => s.patterns[pIdx]?.steps[tIdx]);

  // Granular subscription to active track slot (Ableton-style per-track clip launch)
  const isTrackActive = useEngineStore((s) => pIdx === (s.trackSlots[tIdx] ?? s.currentPattern));

  // Granular subscription to global current pattern (highlight column)
  const isGlobalCurrent = useEngineStore((s) => pIdx === s.currentPattern);

  // Granular subscription to playbackState (playhead status indicator)
  const isPlaying = useEngineStore((s) => s.playbackState === "playing");

  const density = useMemo(() => {
    if (!steps) return 0;
    const hits = steps.filter((v) => v > 0).length;
    return hits / (steps.length || 1);
  }, [steps]);

  const isActive = density > 0;

  const handleClick = useCallback(() => {
    onClick(tIdx, pIdx);
  }, [onClick, tIdx, pIdx]);

  return (
    <button
      onClick={handleClick}
      className={`relative flex-1 overflow-hidden rounded-md transition-all group ${
        isTrackActive ? "ring-1 ring-offset-1 ring-offset-background" : ""
      } ${
        isInChain && !isTrackActive ? "border border-accent/20" : "border border-transparent"
      }`}
      style={{
        height: "28px",
        backgroundColor: isActive
          ? `${trackColor}${Math.round(density * 160 + 40).toString(16).padStart(2, "0")}`
          : "var(--surface-2)",
        // Per-track slot = track color ring; global column = accent ring
        ["--tw-ring-color" as string]: isGlobalCurrent ? "var(--accent)" : trackColor,
      }}
      title={`${trackName} · Pattern ${PATTERN_LABELS[pIdx]} · ${Math.round(density * 100)}% density\nClick to launch clip for this track`}
    >
      {/* Mini step dots */}
      <div className="absolute inset-0 flex items-center justify-center gap-[1px] px-0.5 pointer-events-none">
        {steps?.slice(0, 16).map((v, sIdx) => (
          <div
            key={sIdx}
            className="rounded-full"
            style={{
              width: "2px",
              height: v > 0 ? `${Math.max(2, v * 10)}px` : "2px",
              backgroundColor: v > 0 ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.08)",
              opacity: isTrackActive ? 1 : 0.6,
            }}
          />
        ))}
      </div>

      {/* Playing indicator — show on this track's active slot */}
      {isTrackActive && isPlaying && (
        <div className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-accent animate-pulse pointer-events-none" />
      )}

      {/* Hover overlay (pure CSS/Tailwind group-hover) */}
      <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 pointer-events-none transition-colors" />
    </button>
  );
});

export function PatternMatrix() {
  const tracks = useEngineStore((s) => s.tracks);
  const currentPattern = useEngineStore((s) => s.currentPattern);
  const chain = useEngineStore((s) => s.chain);
  const copyPattern = useEngineStore((s) => s.copyPattern);
  const setCurrentPattern = useEngineStore((s) => s.setCurrentPattern);
  const resetTrackSlots = useEngineStore((s) => s.resetTrackSlots);
  const setTrackSlot = useEngineStore((s) => s.setTrackSlot);

  const [copySource, setCopySource] = useState<number | null>(null);

  // Use a ref to keep track of copySource so the handleCellClick callback is stable
  const copySourceRef = useRef<number | null>(null);

  // Update ref in useEffect to follow pure render guidelines and avoid ESLint errors
  useEffect(() => {
    copySourceRef.current = copySource;
  }, [copySource]);

  // Chain presence map
  const chainMap = useMemo(() => {
    const map = new Set<number>();
    chain.forEach((idx) => map.add(idx));
    return map;
  }, [chain]);

  const handleCellClick = useCallback(
    (trackIdx: number, patternIdx: number) => {
      const src = copySourceRef.current;
      if (src !== null) {
        copyPattern(src, patternIdx);
        setCopySource(null);
        return;
      }
      // Set this track's individual clip slot so it reads from patternIdx
      // independently, enabling Ableton-style per-track clip launching.
      setTrackSlot(trackIdx, patternIdx);
    },
    [copyPattern, setTrackSlot]
  );

  const handleCopy = useCallback(() => {
    setCopySource((prev) => (prev === currentPattern ? null : currentPattern));
  }, [currentPattern]);

  return (
    <div className="flex flex-col gap-2">
      {/* Header row: pattern labels — clicking resets ALL track slots to this pattern */}
      <div className="flex items-center gap-1">
        <div className="w-20 text-[9px] font-bold uppercase tracking-[0.18em] text-muted" />
        <div className="flex flex-1 gap-1">
          {PATTERN_LABELS.map((label, i) => (
            <button
              key={i}
              onClick={() => { setCurrentPattern(i); resetTrackSlots(); }}
              className={`flex-1 rounded-md py-1 text-[10px] font-bold transition-colors ${
                i === currentPattern
                  ? "bg-accent text-[#1a1408]"
                  : chainMap.has(i)
                    ? "bg-accent/15 text-accent"
                    : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-foreground"
              }`}
              title={`Switch all tracks to pattern ${label}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={handleCopy}
          className={`ml-1 rounded-md px-2 py-1 text-[10px] font-semibold transition-colors ${
            copySource !== null
              ? "bg-accent text-[#1a1408]"
              : "bg-surface-2 text-muted hover:bg-surface-3"
          }`}
          title="Copy pattern"
        >
          {copySource !== null ? "Cancel" : "Copy"}
        </button>
      </div>

      {/* Grid rows */}
      <div className="flex flex-col gap-1">
        {tracks.map((track, tIdx) => {
          const trackName = track.customSampleName || DEFAULT_KIT[tIdx]?.name || `T${tIdx + 1}`;
          const trackColor = DEFAULT_KIT[tIdx]?.color || "#8b5cf6";

          return (
            <div key={tIdx} className="flex items-center gap-1">
              {/* Track label */}
              <div
                className="flex w-20 items-center gap-1.5 rounded-md bg-surface-2 px-1.5 py-1"
                style={{ borderLeft: `2px solid ${trackColor}` }}
              >
                <div
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: trackColor }}
                />
                <span className="truncate text-[10px] font-semibold text-foreground">
                  {trackName}
                </span>
              </div>

              {/* Pattern cells */}
              <div className="flex flex-1 gap-1">
                {PATTERN_LABELS.map((_, pIdx) => (
                  <PatternCell
                    key={pIdx}
                    tIdx={tIdx}
                    pIdx={pIdx}
                    trackColor={trackColor}
                    trackName={trackName}
                    isInChain={chainMap.has(pIdx)}
                    onClick={handleCellClick}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[9px] text-muted">
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-sm bg-accent" />
          <span>Current</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-sm border border-accent/30" />
          <span>In chain</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-sm bg-surface-2" />
          <span>Empty</span>
        </div>
      </div>
    </div>
  );
}
