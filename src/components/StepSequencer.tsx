"use client";

import { useEngineStore, nextProbability, MAX_TRACKS } from "@/store/engine";
import { useCallback, memo, useEffect, useRef, useState } from "react";
import { EuclideanPopover } from "@/components/EuclideanPopover";
import { StepDetailPopover } from "@/components/StepDetailPopover";
import { TRACK_TEMPLATES, TRACK_COLORS, type TrackSound } from "@/lib/sounds";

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

// ── Single Step Cell ───────────────────────────────────────────
const StepCell = memo(function StepCell({
  velocity,
  probability,
  nudge,
  isCurrent,
  color,
  onPaint,
  onErase,
  onRightClick,
  onOpenDetail,
  onCtrlClick,
  beatStart,
}: {
  velocity: number;
  probability: number;
  nudge: number;
  isCurrent: boolean;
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
    activeStateClass = "border-border-strong bg-surface-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_26px_rgba(0,0,0,0.26)]";
  }

  useEffect(() => {
    return clearSingleClickEraseTimer;
  }, [clearSingleClickEraseTimer]);

  return (
    <button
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
        ${isCurrent && !active ? "ring-2 ring-accent/70 border-accent/40 bg-accent/10" : ""}
        ${isCurrent && active ? "ring-2 ring-white/70 scale-[1.02]" : ""}
        ${hasProb ? "ring-1 ring-cyan/40" : ""}
      `}
    >
      {active && (
        <div
          className="absolute inset-x-1 bottom-1 rounded-md transition-all duration-75"
          style={{
            background: `linear-gradient(180deg, ${color}, ${color}cc)`,
            height: `${Math.max(velocity * 100, 18)}%`,
            opacity: isCurrent ? 1 : 0.8,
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
  trackIndex,
  trackCount,
  name,
  color,
  steps,
  probabilities,
  nudgeArr,
  melodic,
  pianoRollOpen,
  currentStep,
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
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  trackId: number;
  trackIndex: number;
  trackCount: number;
  name: string;
  color: string;
  steps: number[];
  probabilities: number[];
  nudgeArr: number[];
  melodic: boolean;
  pianoRollOpen: boolean;
  currentStep: number;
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
  onDuplicate: (trackId: number) => void;
  onRemove: (trackId: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
}) {
  return (
    <div className="relative min-w-max rounded-md border border-border bg-surface-2 p-1.5 shadow-[0_8px_18px_rgba(0,0,0,0.18)]">
      {/* Track label + management */}
      <div className="sticky left-0 z-20 flex w-36 shrink-0 flex-col gap-0.5 rounded-md border border-border bg-surface-2 px-2 py-1 backdrop-blur-sm">
        <div
          className={`flex items-center gap-2 ${melodic ? "cursor-pointer hover:opacity-80" : ""}`}
          onClick={() => melodic && onTogglePianoRoll(trackId)}
          title={melodic ? `${pianoRollOpen ? "Close" : "Open"} piano roll` : ""}
        >
          <div
            className={`h-7 w-1.5 shrink-0 rounded-full ${
               pianoRollOpen ? "ring-2 ring-accent ring-offset-1 ring-offset-background" : ""
             }`}
            style={{ backgroundColor: color }}
          />
          <div className="min-w-0 flex-1">
            <span className={`block truncate text-[12px] font-semibold tracking-tight leading-tight ${pianoRollOpen ? "text-accent" : "text-foreground"}`}>
              {name}
              {melodic && <span className="ml-1 text-[9px] opacity-60">♪</span>}
            </span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-muted/80 leading-tight">
              {melodic ? "Piano" : "Rhythm"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-px">
          <button
            onClick={(e) => { e.stopPropagation(); onMoveUp(trackIndex); }}
            disabled={trackIndex === 0}
            className="h-4 w-4 rounded text-[8px] text-muted hover:text-foreground disabled:opacity-20"
            title="Move up"
          >▲</button>
          <button
            onClick={(e) => { e.stopPropagation(); onMoveDown(trackIndex); }}
            disabled={trackIndex === trackCount - 1}
            className="h-4 w-4 rounded text-[8px] text-muted hover:text-foreground disabled:opacity-20"
            title="Move down"
          >▼</button>
          <button
            onClick={(e) => { e.stopPropagation(); onDuplicate(trackId); }}
            className="h-4 rounded px-1 text-[8px] font-bold text-muted hover:bg-accent/15 hover:text-accent"
            title="Duplicate track"
          >DUP</button>
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(trackId); }}
            disabled={trackCount <= 1}
            className="h-4 rounded px-1 text-[8px] font-bold text-muted hover:bg-danger/20 hover:text-danger disabled:opacity-20"
            title="Remove track"
          >DEL</button>
        </div>
      </div>

      {/* Steps */}
      <div className="mx-2 flex items-center gap-0.5">
        {steps.map((velocity, stepIdx) => (
          <StepCell
            key={stepIdx}
            velocity={velocity}
            probability={probabilities[stepIdx] ?? 1.0}
            nudge={nudgeArr[stepIdx] ?? 0}
            isCurrent={currentStep === stepIdx}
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
  const currentStep = useEngineStore((s) => s.currentStep);
  const toggleStep = useEngineStore((s) => s.toggleStep);
  const setStepProbability = useEngineStore((s) => s.setStepProbability);
  const dragSeenRef = useRef<Set<string>>(new Set());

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

  const addTrack = useEngineStore((s) => s.addTrack);
  const removeTrack = useEngineStore((s) => s.removeTrack);
  const duplicateTrack = useEngineStore((s) => s.duplicateTrack);
  const moveTrack = useEngineStore((s) => s.moveTrack);
  const trackCount = useEngineStore((s) => s.tracks.length);

  const [euclideanTrack, setEuclideanTrack] = useState<number | null>(null);
  const [addPickerOpen, setAddPickerOpen] = useState(false);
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

  const handleDuplicate = useCallback(
    (trackId: number) => duplicateTrack(trackId),
    [duplicateTrack]
  );

  const handleRemove = useCallback(
    (trackId: number) => removeTrack(trackId),
    [removeTrack]
  );

  const handleMoveUp = useCallback(
    (index: number) => { if (index > 0) moveTrack(index, index - 1); },
    [moveTrack]
  );

  const handleMoveDown = useCallback(
    (index: number) => { if (index < trackCount - 1) moveTrack(index, index + 1); },
    [moveTrack, trackCount]
  );

  const handleAddTrack = useCallback(
    (sound: TrackSound) => {
      const usedColors = new Set(tracks.map((t) => t.sound.color));
      const freshColor = TRACK_COLORS.find((c) => !usedColors.has(c)) ?? TRACK_COLORS[tracks.length % TRACK_COLORS.length];
      addTrack({ ...sound, color: freshColor });
      setAddPickerOpen(false);
    },
    [addTrack, tracks]
  );

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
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
          <span className="font-mono">
            <span className="text-accent">▸</span> {currentStep + 1}/{totalSteps}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 px-3 pb-3 pt-2">
        <div className="h-full overflow-auto rounded-lg border border-border bg-surface-2">
          <div className="min-w-max p-2">
            <div className="sticky top-0 z-30 mb-1.5 rounded-md border border-border bg-surface-2 px-2 py-1 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className="w-36 shrink-0 text-[9px] font-bold uppercase tracking-[0.18em] text-muted/90">
                  Track
                </div>
                <div className="mx-2 flex items-center gap-0.5">
                  {tracks[0]?.steps.map((_, i) => (
                    <div
                      key={i}
                      className={`w-8 text-center text-[9px] font-mono ${
                        currentStep === i ? "font-bold text-accent" : "text-muted/60"
                      } ${i > 0 && i % 4 === 0 ? "ml-1" : ""}`}
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
                <div className="ml-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-muted/90">
                  Tools
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pb-1">
              {tracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  trackId={track.id}
                  trackIndex={idx}
                  trackCount={tracks.length}
                  name={track.sound.name}
                  color={track.sound.color}
                  steps={track.steps}
                  probabilities={track.probabilities}
                  nudgeArr={track.nudge}
                  melodic={track.sound.melodic}
                  pianoRollOpen={pianoRollTrack === track.id}
                  currentStep={currentStep}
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
                  onDuplicate={handleDuplicate}
                  onRemove={handleRemove}
                  onMoveUp={handleMoveUp}
                  onMoveDown={handleMoveDown}
                />
              ))}

              {/* Add Track */}
              {tracks.length < MAX_TRACKS && (
                <div className="relative">
                  <button
                    onClick={() => setAddPickerOpen((v) => !v)}
                    className={`flex w-full items-center justify-center gap-2 rounded-md border border-dashed px-3 py-2 text-[11px] font-semibold transition-colors ${
                      addPickerOpen
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-border text-muted hover:border-accent/40 hover:bg-surface-3 hover:text-foreground"
                    }`}
                  >
                    <span className="text-base leading-none">+</span>
                    Add Track
                    <span className="font-mono text-[9px] text-muted">({tracks.length}/{MAX_TRACKS})</span>
                  </button>
                  {addPickerOpen && (
                    <AddTrackPicker
                      onSelect={handleAddTrack}
                      onClose={() => setAddPickerOpen(false)}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Add Track Picker ────────────────────────────────────────
const TEMPLATE_GROUPS: { label: string; filter: (s: TrackSound) => boolean }[] = [
  { label: "Drums", filter: (s) => !s.melodic },
  { label: "Melodic", filter: (s) => s.melodic },
];

function AddTrackPicker({
  onSelect,
  onClose,
}: {
  onSelect: (sound: TrackSound) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-surface p-2 shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
    >
      {TEMPLATE_GROUPS.map((group) => {
        const items = TRACK_TEMPLATES.filter(group.filter);
        if (items.length === 0) return null;
        return (
          <div key={group.label} className="mb-2 last:mb-0">
            <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-muted">
              {group.label}
            </div>
            <div className="flex flex-wrap gap-1">
              {items.map((tpl) => (
                <button
                  key={tpl.name}
                  onClick={() => onSelect(tpl)}
                  className="flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-1.5 text-[11px] font-medium transition-colors hover:border-accent/40 hover:bg-surface-3"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: tpl.color }}
                  />
                  {tpl.name}
                  {tpl.melodic && (
                    <span className="text-[9px] text-muted">♪</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
