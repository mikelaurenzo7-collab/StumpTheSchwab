"use client";

import { useCallback, useMemo, useState, memo, useRef } from "react";
import { useEngineStore, PATTERN_LABELS } from "@/store/engine";
import { DEFAULT_KIT } from "@/lib/sounds";
import { useShallow } from "zustand/react/shallow";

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
  trackName: string;
  trackColor: string;
  isInChain: boolean;
  onClick: (tIdx: number, pIdx: number) => void;
}

const PlayingIndicator = memo(({ tIdx, pIdx }: { tIdx: number; pIdx: number }) => {
  const isVisible = useEngineStore((s) =>
    s.playbackState === "playing" && pIdx === (s.trackSlots[tIdx] ?? s.currentPattern)
  );

  if (!isVisible) return null;
  return <div className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />;
});
PlayingIndicator.displayName = "PlayingIndicator";

const PatternCell = memo(({ tIdx, pIdx, trackName, trackColor, isInChain, onClick }: PatternCellProps) => {
  // Granular subscriptions to isolate re-renders
  // Cell only re-renders if its track's active slot moves here, or if the global pattern changes
  const isTrackActive = useEngineStore((s) => pIdx === (s.trackSlots[tIdx] ?? s.currentPattern));
  const isGlobalCurrent = useEngineStore((s) => pIdx === s.currentPattern);

  // Density depends on pattern data. This component will re-render if the
  // saved pattern data for this specific track/pattern changes.
  // Note: We use useShallow because s.patterns[pIdx]?.steps[tIdx] is a new array
  // every time that specific pattern is snapshotted (e.g. on pattern switch).
  const steps = useEngineStore(useShallow((s) => s.patterns[pIdx]?.steps[tIdx] ?? []));

  const density = useMemo(() => {
    const hits = steps.filter((v) => v > 0).length;
    return hits / (steps.length || 1);
  }, [steps]);

  const isActive = density > 0;

  return (
    <button
      onClick={() => onClick(tIdx, pIdx)}
      className={`group relative flex-1 overflow-hidden rounded-md transition-all ${
        isTrackActive
          ? "ring-1 ring-offset-1 ring-offset-background"
          : ""
      } ${
        isInChain && !isTrackActive
          ? "border border-accent/20"
          : "border border-transparent"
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
      <div className="absolute inset-0 flex items-center justify-center gap-[1px] px-0.5">
        {steps.slice(0, 16).map((v, sIdx) => (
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

      <PlayingIndicator tIdx={tIdx} pIdx={pIdx} />

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
    </button>
  );
});

PatternCell.displayName = "PatternCell";

interface PatternRowProps {
  tIdx: number;
  chainMap: Set<number>;
  onCellClick: (tIdx: number, pIdx: number) => void;
}

const PatternRow = memo(({ tIdx, chainMap, onCellClick }: PatternRowProps) => {
  // Subscribe only to the minimal track info needed to avoid re-renders on step changes
  const customSampleName = useEngineStore((s) => s.tracks[tIdx]?.customSampleName);
  const trackName = customSampleName || DEFAULT_KIT[tIdx]?.name || `T${tIdx + 1}`;
  const trackColor = DEFAULT_KIT[tIdx]?.color || "#8b5cf6";

  return (
    <div className="flex items-center gap-1">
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
            trackName={trackName}
            trackColor={trackColor}
            isInChain={chainMap.has(pIdx)}
            onClick={onCellClick}
          />
        ))}
      </div>
    </div>
  );
});

PatternRow.displayName = "PatternRow";

interface PatternHeaderProps {
  chainMap: Set<number>;
  copySource: number | null;
  onCopyToggle: () => void;
}

const PatternHeader = memo(({ chainMap, copySource, onCopyToggle }: PatternHeaderProps) => {
  const currentPattern = useEngineStore((s) => s.currentPattern);
  const setCurrentPattern = useEngineStore((s) => s.setCurrentPattern);
  const resetTrackSlots = useEngineStore((s) => s.resetTrackSlots);

  return (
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
        onClick={onCopyToggle}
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
  );
});

PatternHeader.displayName = "PatternHeader";

export function PatternMatrix() {
  // Use track length instead of full tracks array to avoid re-rendering on step changes
  const trackCount = useEngineStore((s) => s.tracks.length);
  const chain = useEngineStore(useShallow((s) => s.chain));
  const currentPattern = useEngineStore((s) => s.currentPattern);
  const copyPattern = useEngineStore((s) => s.copyPattern);
  const setTrackSlot = useEngineStore((s) => s.setTrackSlot);

  const [copySource, setCopySource] = useState<number | null>(null);

  // Use a ref to make handleCellClick stable even when copySource changes.
  // This prevents all cells from re-rendering when entering/exiting copy mode.
  const copySourceRef = useRef<number | null>(null);
  copySourceRef.current = copySource;

  // Chain presence map
  const chainMap = useMemo(() => {
    const map = new Set<number>();
    chain.forEach((idx) => map.add(idx));
    return map;
  }, [chain]);

  const handleCellClick = useCallback(
    (trackIdx: number, patternIdx: number) => {
      if (copySourceRef.current !== null) {
        copyPattern(copySourceRef.current, patternIdx);
        setCopySource(null);
        return;
      }
      setTrackSlot(trackIdx, patternIdx);
    },
    [copyPattern, setTrackSlot]
  );

  const handleCopy = useCallback(() => {
    setCopySource((prev) => (prev === currentPattern ? null : currentPattern));
  }, [currentPattern]);

  return (
    <div className="flex flex-col gap-2">
      <PatternHeader
        chainMap={chainMap}
        copySource={copySource}
        onCopyToggle={handleCopy}
      />

      <div className="flex flex-col gap-1">
        {Array.from({ length: trackCount }).map((_, tIdx) => (
          <PatternRow
            key={tIdx}
            tIdx={tIdx}
            chainMap={chainMap}
            onCellClick={handleCellClick}
          />
        ))}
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
