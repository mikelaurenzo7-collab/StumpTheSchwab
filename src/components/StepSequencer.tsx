"use client";

import { useEngineStore, nextProbability } from "@/store/engine";
import { useCallback, memo, useEffect, useRef, useState } from "react";
import { EuclideanPopover } from "@/components/EuclideanPopover";
import { StepDetailPopover } from "@/components/StepDetailPopover";

// Paint mode lives in a module-level ref-style holder so onMouseEnter on a
// memoized cell can read it without re-render churn. Only one drag is active
// at a time, app-wide.
type PaintMode = "paint" | "erase" | null;
const paintState: { mode: PaintMode } = { mode: null };
const SINGLE_CLICK_COMMIT_DELAY_MS = 350;

const velLabel = (v: number) =>
  v >= 1 ? "Full" : v >= 0.75 ? "High" : v >= 0.5 ? "Med" : "Soft";

const probLabel = (p: number) =>
  p >= 1 ? "100%" : p >= 0.75 ? "75%" : p >= 0.5 ? "50%" : "25%";

// ── Playback Status Readout ───────────────────────────────────
/**
 * Isolated component for the "▸ 1/16" status text.
 * Prevents re-rendering the whole sequencer header on every step change.
 */
const PlaybackStatus = memo(function PlaybackStatus({ totalSteps }: { totalSteps: number }) {
  const currentStep = useEngineStore((s) => s.currentStep);
  return (
    <span className="font-mono">
      <span className="text-accent">▸</span> {currentStep + 1}/{totalSteps}
    </span>
  );
});

// ── Playhead Controller ───────────────────────────────────────
/**
 * Headless component that syncs the store's currentStep to a DOM attribute
 * on the grid container. This allows playhead highlighting via CSS without
 * triggering React re-renders for the hundreds of cells in the grid.
 */
function PlayheadController({ gridRef }: { gridRef: React.RefObject<HTMLDivElement | null> }) {
  useEffect(() => {
    // Direct subscription to avoid React re-render of the parent
    const unsub = useEngineStore.subscribe(
      (s) => s.currentStep,
      (currentStep) => {
        if (gridRef.current) {
          gridRef.current.setAttribute("data-current-step", currentStep.toString());
        }
      }
    );
    return unsub;
  }, [gridRef]);
  return null;
}

// ── Step Number Label ─────────────────────────────────────────
const StepNumber = memo(function StepNumber({
  index,
  beatStart
}: {
  index: number;
  beatStart: boolean;
}) {
  return (
    <div
      data-step-index={index}
      className={`w-8 text-center text-[9px] font-mono text-muted/60 ${
        beatStart ? "ml-1" : ""
      }`}
    >
      {index + 1}
    </div>
  );
});

// ── Single Step Cell ───────────────────────────────────────────
const StepCell = memo(function StepCell({
  index,
  velocity,
  probability,
  nudge,
  color,
  onPaint,
  onErase,
  onRightClick,
  onOpenDetail,
  onCtrlClick,
  beatStart,
}: {
  index: number;
  velocity: number;
  probability: number;
  nudge: number;
  color: string;
  onPaint: () => void;
  onErase: () => void;
  onRightClick: (rect: DOMRect) => void;
  onOpenDetail: (rect: DOMRect) => void;
  onCtrlClick: () => void;
  beatStart: boolean;
}) {
  const singleClickEraseTimer = useRef<number | null>(null);
  const clearSingleClickEraseTimer = useCallback(() => {
    if (singleClickEraseTimer.current !== null) {
      window.clearTimeout(singleClickEraseTimer.current);
      singleClickEraseTimer.current = null;
    }
  }, []);
  const active = velocity > 0;
  const hasProb = active && probability < 1;
  const hasNudge = active && nudge !== 0;
  let activeStateClass = "border-border bg-surface-2 hover:border-accent/35 hover:bg-surface-3";
  if (active) {
    activeStateClass = "border-border-strong bg-surface-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_26px_rgba(0,0,0,0.26)] step-cell-active";
  }

  useEffect(() => {
    return clearSingleClickEraseTimer;
  }, [clearSingleClickEraseTimer]);

  return (
    <button
      data-step-index={index}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        if (e.detail > 1) {
          clearSingleClickEraseTimer();
          paintState.mode = null;
          return;
        }
        if (e.ctrlKey || e.metaKey) {
          onCtrlClick();
          return;
        }
        if (active) {
          paintState.mode = "erase";
        } else {
          paintState.mode = "paint";
          onPaint();
        }
      }}
      onClick={(e) => {
        if (!active || e.ctrlKey || e.metaKey || e.detail > 1) return;
        clearSingleClickEraseTimer();
        singleClickEraseTimer.current = window.setTimeout(() => {
          onErase();
          singleClickEraseTimer.current = null;
        }, SINGLE_CLICK_COMMIT_DELAY_MS);
      }}
      onMouseEnter={() => {
        if (paintState.mode === "paint" && !active) {
          onPaint();
        } else if (paintState.mode === "erase" && active) {
          onErase();
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        onRightClick(rect);
      }}
      onDoubleClick={(e) => {
        e.preventDefault();
        clearSingleClickEraseTimer();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        onOpenDetail(rect);
      }}
      title={
        active
          ? `${velLabel(velocity)} (${Math.round(velocity * 100)}%)${hasProb ? ` — ${probLabel(probability)} chance` : ""}${hasNudge ? ` — nudge ${nudge > 0 ? "+" : ""}${Math.round(nudge * 100)}%` : ""} — double-click: shape step`
          : "Click or drag to paint · double-click: shape step"
      }
      className={`
        relative h-8 w-8 rounded-md border overflow-hidden select-none transition-all duration-75
        ${beatStart ? "ml-1" : ""}
        ${activeStateClass}
        ${hasProb ? "ring-1 ring-cyan/40" : ""}
      `}
    >
      {active && (
        <div
          className="velocity-bar absolute inset-x-1 bottom-1 rounded-md transition-all duration-75"
          style={{
            background: `linear-gradient(180deg, ${color}, ${color}cc)`,
            height: `${Math.max(velocity * 100, 18)}%`,
            opacity: 0.8,
            boxShadow: `0 0 18px ${color}55`,
          }}
        />
      )}
      {active && (
        <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-surface-30" />
      )}
      {hasProb && (
        <span
          className="absolute bottom-1 left-1 text-[8px] font-mono leading-none text-foreground font-bold"
          style={{ textShadow: "0 0 3px rgba(0,0,0,0.8)" }}
        >
          {Math.round(probability * 100)}
        </span>
      )}
      {hasNudge && (
        <span
          className="absolute top-1 right-1 text-[8px] font-mono leading-none text-yellow-300 font-bold"
          style={{ textShadow: "0 0 3px rgba(0,0,0,0.8)" }}
        >
          {nudge > 0 ? ">" : "<"}
        </span>
      )}
    </button>
  );
});

// ── Track Row ──────────────────────────────────────────────────
const TrackRow = memo(function TrackRow({
  trackId,
  name,
  color,
  steps,
  probabilities,
  nudgeArr,
  melodic,
  pianoRollOpen,
  canPaste,
  euclideanOpen,
  onPaintStep,
  onEraseStep,
  onRightClickStep,
  onCtrlClick,
  onClearTrack,
  onTogglePianoRoll,
  onCopyTrack,
  onPasteTrack,
  onHumanizeTrack,
  onOpenEuclidean,
  onCloseEuclidean,
}: {
  trackId: number;
  name: string;
  color: string;
  steps: number[];
  probabilities: number[];
  nudgeArr: number[];
  melodic: boolean;
  pianoRollOpen: boolean;
  canPaste: boolean;
  euclideanOpen: boolean;
  onPaintStep: (trackId: number, step: number) => void;
  onEraseStep: (trackId: number, step: number) => void;
  onRightClickStep: (trackId: number, step: number, rect: DOMRect) => void;
  onCtrlClick: (trackId: number, step: number) => void;
  onClearTrack: (trackId: number) => void;
  onTogglePianoRoll: (trackId: number) => void;
  onCopyTrack: (trackId: number) => void;
  onPasteTrack: (trackId: number) => void;
  onHumanizeTrack: (trackId: number) => void;
  onOpenEuclidean: (trackId: number) => void;
  onCloseEuclidean: () => void;
}) {
  return (
    <div className="relative min-w-max rounded-md border border-border bg-surface-2 p-1.5 shadow-[0_8px_18px_rgba(0,0,0,0.18)]">
      {/* Track label */}
      <div
        className={`sticky left-0 z-20 flex w-32 shrink-0 items-center gap-2 rounded-md border border-border bg-surface-2 px-2 py-1 pr-2 backdrop-blur-sm ${
          melodic ? "cursor-pointer hover:opacity-80" : ""
        }`}
        onClick={() => melodic && onTogglePianoRoll(trackId)}
        title={melodic ? `${pianoRollOpen ? "Close" : "Open"} piano roll` : ""}
      >
        {/* Track color rail anchors the row and separates instruments at scan speed. */}
        <div
          className={`h-7 w-1.5 shrink-0 rounded-full ${
             pianoRollOpen ? "ring-2 ring-accent ring-offset-1 ring-offset-background" : ""
           }`}
          style={{ backgroundColor: color }}
        />
        <div className="min-w-0">
          <span className={`block truncate text-[12px] font-semibold tracking-tight leading-tight ${pianoRollOpen ? "text-accent" : "text-foreground"}`}>
            {name}
            {melodic && <span className="ml-1 text-[9px] opacity-60">♪</span>}
          </span>
          <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-muted/80 leading-tight">
            {melodic ? "Piano" : "Rhythm"}
          </span>
        </div>
      </div>

      {/* Steps */}
      <div className="mx-2 flex items-center gap-0.5">
        {steps.map((velocity, stepIdx) => (
          <StepCell
            key={stepIdx}
            index={stepIdx}
            velocity={velocity}
            probability={probabilities[stepIdx] ?? 1.0}
            nudge={nudgeArr[stepIdx] ?? 0}
            color={color}
            beatStart={stepIdx > 0 && stepIdx % 4 === 0}
            onPaint={() => onPaintStep(trackId, stepIdx)}
            onErase={() => onEraseStep(trackId, stepIdx)}
            onRightClick={(rect: DOMRect) => onRightClickStep(trackId, stepIdx, rect)}
            onOpenDetail={(rect: DOMRect) => onRightClickStep(trackId, stepIdx, rect)}
            onCtrlClick={() => onCtrlClick(trackId, stepIdx)}
          />
        ))}
      </div>

      {/* Core groove actions stay visible so editing is discoverable without hover. */}
      <div
        className="sticky right-0 z-20 ml-1.5 flex items-center gap-0.5 rounded-md border border-border bg-surface-2 px-1.5 py-1 backdrop-blur-sm"
      >
        <button
          onClick={() => onCopyTrack(trackId)}
          className="button-secondary h-6 rounded-full px-2 text-[9px] font-bold"
          title={`Copy ${name} pattern`}
        >
          Copy
        </button>
        <button
          onClick={() => onPasteTrack(trackId)}
          disabled={!canPaste}
          className="button-secondary h-6 rounded-full px-2 text-[9px] font-bold hover:bg-accent-dim/30 hover:text-accent disabled:hover:text-muted"
          title={canPaste ? `Paste into ${name}` : "Copy a track first"}
        >
          Paste
        </button>
        <button
          onClick={() => onHumanizeTrack(trackId)}
          className="button-secondary h-6 rounded-full px-2 text-[9px] font-bold hover:bg-accent-dim/30 hover:text-accent"
          title={`Humanize ${name} — slight velocity randomization`}
        >
          Feel
        </button>
        <button
          onClick={() => onOpenEuclidean(trackId)}
          className={`h-6 rounded-full px-2 text-[9px] font-bold transition-colors ${
            euclideanOpen
              ? "bg-accent text-white"
              : "button-secondary hover:bg-accent-dim/30 hover:text-accent"
           }`}
          title={`Euclidean fill for ${name}`}
        >
          Fill
        </button>
        <button
          onClick={() => onClearTrack(trackId)}
          className="button-secondary h-6 rounded-full px-2 text-[9px] font-bold hover:bg-danger/20 hover:text-danger"
          title={`Clear ${name}`}
        >
          Clear
        </button>

        {euclideanOpen && (
          <EuclideanPopover
            trackId={trackId}
            trackName={name}
            trackColor={color}
            onClose={onCloseEuclidean}
          />
        )}
      </div>
    </div>
  );
});

// ── Step Sequencer Grid ────────────────────────────────────────
export function StepSequencer() {
  const tracks = useEngineStore((s) => s.tracks);
  const toggleStep = useEngineStore((s) => s.toggleStep);
  const setStepProbability = useEngineStore((s) => s.setStepProbability);
  const dragSeenRef = useRef<Set<string>>(new Set());
  const gridRef = useRef<HTMLDivElement>(null);

  // Clear paint mode whenever the mouse is released anywhere on the page.
  useEffect(() => {
    const end = () => {
      paintState.mode = null;
      dragSeenRef.current.clear();
    };
    window.addEventListener("mouseup", end);
    window.addEventListener("mouseleave", end);
    return () => {
      window.removeEventListener("mouseup", end);
      window.removeEventListener("mouseleave", end);
    };
  }, []);
  const clearTrack = useEngineStore((s) => s.clearTrack);
  const pianoRollTrack = useEngineStore((s) => s.pianoRollTrack);
  const setPianoRollTrack = useEngineStore((s) => s.setPianoRollTrack);
  const copyTrackSteps = useEngineStore((s) => s.copyTrackSteps);
  const pasteTrackSteps = useEngineStore((s) => s.pasteTrackSteps);
  const humanize = useEngineStore((s) => s.humanize);
  const canPaste = useEngineStore((s) => s.trackClipboard !== null);

  const [euclideanTrack, setEuclideanTrack] = useState<number | null>(null);
  const [detailStep, setDetailStep] = useState<{
    trackId: number;
    step: number;
    rect: DOMRect;
  } | null>(null);
  const totalSteps = tracks[0]?.steps.length ?? 0;
  const activeTrackCount = tracks.reduce(
    (count, track) => count + (track.steps.some((step) => step > 0) ? 1 : 0),
    0
  );

  const handlePaintStep = useCallback(
    (trackId: number, step: number) => {
      const key = `${trackId}:${step}`;
      if (dragSeenRef.current.has(key)) return;
      dragSeenRef.current.add(key);
      const t = useEngineStore.getState().tracks[trackId];
      if (!t || t.steps[step] > 0) return;
      toggleStep(trackId, step);
    },
    [toggleStep]
  );

  const handleEraseStep = useCallback(
    (trackId: number, step: number) => {
      const key = `${trackId}:${step}`;
      if (dragSeenRef.current.has(key)) return;
      dragSeenRef.current.add(key);
      const t = useEngineStore.getState().tracks[trackId];
      if (!t || t.steps[step] === 0) return;
      toggleStep(trackId, step);
    },
    [toggleStep]
  );

  const handleRightClickStep = useCallback(
    (trackId: number, step: number, rect: DOMRect) => {
      const track = useEngineStore.getState().tracks[trackId];
      if (track.steps[step] <= 0) {
        toggleStep(trackId, step);
      }
      setDetailStep({ trackId, step, rect });
    },
    [toggleStep]
  );

  const handleCtrlClick = useCallback(
    (trackId: number, step: number) => {
      const track = useEngineStore.getState().tracks[trackId];
      if (track.steps[step] > 0) {
        setStepProbability(trackId, step, nextProbability(track.probabilities[step]));
      } else {
        toggleStep(trackId, step);
      }
    },
    [toggleStep, setStepProbability]
  );

  const handleClear = useCallback(
    (trackId: number) => clearTrack(trackId),
    [clearTrack]
  );

  const handleTogglePianoRoll = useCallback(
    (trackId: number) => {
      setPianoRollTrack(pianoRollTrack === trackId ? null : trackId);
    },
    [pianoRollTrack, setPianoRollTrack]
  );

  const handleCopyTrack = useCallback(
    (trackId: number) => copyTrackSteps(trackId),
    [copyTrackSteps]
  );

  const handlePasteTrack = useCallback(
    (trackId: number) => pasteTrackSteps(trackId),
    [pasteTrackSteps]
  );

  const handleHumanizeTrack = useCallback(
    (trackId: number) => humanize(trackId, 0.15),
    [humanize]
  );

  const handleOpenEuclidean = useCallback(
    (trackId: number) => setEuclideanTrack(trackId),
    []
  );

  const handleCloseEuclidean = useCallback(() => setEuclideanTrack(null), []);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <PlayheadController gridRef={gridRef} />
      {detailStep && (
        <StepDetailPopover
          trackId={detailStep.trackId}
          step={detailStep.step}
          anchorRect={detailStep.rect}
          onClose={() => setDetailStep(null)}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-surface px-3 py-1.5">
        <div className="flex items-baseline gap-3">
          <h2 className="text-[12px] font-bold tracking-tight text-foreground">
            Step canvas
          </h2>
          <span className="text-[10px] font-mono text-muted">
            {tracks.length} lanes · {totalSteps} steps · {activeTrackCount} active
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted">
          <span><kbd className="kbd">drag</kbd> paint</span>
          <span><kbd className="kbd">dbl-click</kbd> shape</span>
          <span><kbd className="kbd">ctrl-click</kbd> chance</span>
          <span><kbd className="kbd">E</kbd> Euclid</span>
          <span className="opacity-40">·</span>
          <PlaybackStatus totalSteps={totalSteps} />
        </div>
      </div>

      <div className="min-h-0 flex-1 px-3 pb-3 pt-2">
        <div
          ref={gridRef}
          className="h-full overflow-auto rounded-lg border border-border bg-surface-2"
        >
          <div className="min-w-max p-2">
            <div className="sticky top-0 z-30 mb-1.5 rounded-md border border-border bg-surface-2 px-2 py-1 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className="w-32 shrink-0 text-[9px] font-bold uppercase tracking-[0.18em] text-muted/90">
                  Track
                </div>
                <div className="mx-2 flex items-center gap-0.5">
                  {tracks[0]?.steps.map((_, i) => (
                    <StepNumber key={i} index={i} beatStart={i > 0 && i % 4 === 0} />
                  ))}
                </div>
                <div className="ml-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-muted/90">
                  Tools
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pb-1">
              {tracks.map((track) => (
                <TrackRow
                  key={track.id}
                  trackId={track.id}
                  name={track.sound.name}
                  color={track.sound.color}
                  steps={track.steps}
                  probabilities={track.probabilities}
                  nudgeArr={track.nudge}
                  melodic={track.sound.melodic}
                  pianoRollOpen={pianoRollTrack === track.id}
                  canPaste={canPaste}
                  euclideanOpen={euclideanTrack === track.id}
                  onPaintStep={handlePaintStep}
                  onEraseStep={handleEraseStep}
                  onRightClickStep={handleRightClickStep}
                  onCtrlClick={handleCtrlClick}
                  onClearTrack={handleClear}
                  onTogglePianoRoll={handleTogglePianoRoll}
                  onCopyTrack={handleCopyTrack}
                  onPasteTrack={handlePasteTrack}
                  onHumanizeTrack={handleHumanizeTrack}
                  onOpenEuclidean={handleOpenEuclidean}
                  onCloseEuclidean={handleCloseEuclidean}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
