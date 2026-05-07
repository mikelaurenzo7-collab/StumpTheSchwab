"use client";

import { useEffect, useRef, useCallback } from "react";
import { useEngineStore, RATCHET_COUNTS } from "@/store/engine";
import { generateNoteRange } from "@/lib/sounds";

interface StepDetailPopoverProps {
  trackId: number;
  step: number;
  anchorRect: DOMRect;
  onClose: () => void;
}

export function StepDetailPopover({ trackId, step, anchorRect, onClose }: StepDetailPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const track = useEngineStore((s) => s.tracks[trackId]);
  const setStepVelocity = useEngineStore((s) => s.setStepVelocity);
  const setStepProbability = useEngineStore((s) => s.setStepProbability);
  const setStepNudge = useEngineStore((s) => s.setStepNudge);
  const setStepNote = useEngineStore((s) => s.setStepNote);
  const setStepLock = useEngineStore((s) => s.setStepLock);
  const setStepRatchet = useEngineStore((s) => s.setStepRatchet);
  const setStepRatchetDecay = useEngineStore((s) => s.setStepRatchetDecay);

  const velocity = track?.steps[step] ?? 0;
  const probability = track?.probabilities[step] ?? 1;
  const nudge = track?.nudge[step] ?? 0;
  const note = track?.notes[step] ?? "";
  const ratchet = track?.ratchets?.[step] ?? 1;
  const ratchetDecay = track?.ratchetDecay?.[step] ?? 0;
  const isMelodic = track?.sound.melodic ?? false;
  const noteRange = track?.sound.noteRange;
  const stepLock = track?.stepLocks?.[step];

  const notes = isMelodic && noteRange
    ? generateNoteRange(noteRange[0], noteRange[1])
    : [];

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    setTimeout(() => {
      document.addEventListener("mousedown", handleClick);
      document.addEventListener("keydown", handleKey);
    }, 0);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const handleVelocity = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setStepVelocity(trackId, step, parseFloat(e.target.value));
    },
    [trackId, step, setStepVelocity]
  );

  const handleProbability = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setStepProbability(trackId, step, parseFloat(e.target.value));
    },
    [trackId, step, setStepProbability]
  );

  const handleNudge = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setStepNudge(trackId, step, parseFloat(e.target.value));
    },
    [trackId, step, setStepNudge]
  );

  const handleNote = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setStepNote(trackId, step, e.target.value);
    },
    [trackId, step, setStepNote]
  );

  if (!track || velocity <= 0) {
    onClose();
    return null;
  }

  const fxLockActive = stepLock && Object.keys(stepLock).length > 0;
  const popoverWidth = 220;
  const ratchetExtra = ratchet > 1 ? 50 : 0;
  const popoverHeight = (isMelodic ? 350 : 310) + 55 + ratchetExtra;
  let left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
  let top = anchorRect.bottom + 6;

  if (left < 8) left = 8;
  if (left + popoverWidth > window.innerWidth - 8) left = window.innerWidth - 8 - popoverWidth;
  if (top + popoverHeight > window.innerHeight - 8) {
    top = anchorRect.top - popoverHeight - 6;
  }

  return (
    <div
      ref={ref}
      className="fixed z-50 bg-surface border border-border rounded-lg shadow-xl p-3 select-none"
      style={{ left, top, width: popoverWidth }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
          {track.sound.name} · Step {step + 1}
        </span>
        <button
          onClick={onClose}
          className="w-4 h-4 flex items-center justify-center text-muted hover:text-foreground text-xs"
        >
          ✕
        </button>
      </div>

      <div className="space-y-2.5">
        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="text-[10px] text-muted">Velocity</label>
            <span className="text-[10px] font-mono text-accent">{Math.round(velocity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.01}
            value={velocity}
            onChange={handleVelocity}
            className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
            style={{ accentColor: track.sound.color }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="text-[10px] text-muted">Probability</label>
            <span className="text-[10px] font-mono text-accent">{Math.round(probability * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.01}
            value={probability}
            onChange={handleProbability}
            className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="text-[10px] text-muted">Nudge</label>
            <span className="text-[10px] font-mono text-accent">
              {nudge === 0 ? "0" : nudge > 0 ? `+${Math.round(nudge * 100)}%` : `${Math.round(nudge * 100)}%`}
            </span>
          </div>
          <input
            type="range"
            min={-0.5}
            max={0.5}
            step={0.01}
            value={nudge}
            onChange={handleNudge}
            onDoubleClick={() => setStepNudge(trackId, step, 0)}
            className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
          />
          <div className="flex justify-between text-[8px] text-muted/50 -mt-0.5">
            <span>early</span>
            <span>late</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-0.5">
            <label className="text-[10px] text-muted">Ratchet</label>
            <span className="text-[10px] font-mono text-accent">
              {ratchet <= 1 ? "Off" : `${ratchet}×`}
            </span>
          </div>
          <div className="flex gap-0.5">
            {RATCHET_COUNTS.map((count) => (
              <button
                key={count}
                onClick={() => setStepRatchet(trackId, step, count)}
                className={`flex-1 rounded py-0.5 text-[9px] font-bold transition-colors ${
                  ratchet === count
                    ? "bg-accent text-[#1a1408]"
                    : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-foreground"
                }`}
              >
                {count === 1 ? "Off" : `${count}×`}
              </button>
            ))}
          </div>
          {ratchet > 1 && (
            <div className="mt-1.5">
              <div className="flex items-center justify-between mb-0.5">
                <label className="text-[10px] text-muted">Decay</label>
                <span className="text-[10px] font-mono text-accent">
                  {ratchetDecay === 0 ? "Flat" : ratchetDecay > 0 ? `↓${Math.round(ratchetDecay * 100)}%` : `↑${Math.round(Math.abs(ratchetDecay) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={ratchetDecay}
                onChange={(e) => setStepRatchetDecay(trackId, step, parseFloat(e.target.value))}
                onDoubleClick={() => setStepRatchetDecay(trackId, step, 0)}
                className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
              />
              <div className="flex justify-between text-[8px] text-muted/50 -mt-0.5">
                <span>crescendo</span>
                <span>decrescendo</span>
              </div>
            </div>
          )}
        </div>

        {isMelodic && notes.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-0.5">
              <label className="text-[10px] text-muted">Note</label>
              <span className="text-[10px] font-mono text-accent">{note || track.sound.note}</span>
            </div>
            <select
              value={note || ""}
              onChange={handleNote}
              className="w-full bg-surface-2 border border-border rounded px-1.5 py-0.5 text-xs text-foreground"
            >
              <option value="">Default ({track.sound.note})</option>
              {notes.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        )}

        {/* Per-step FX locks */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Step Lock
            </span>
            {fxLockActive && (
              <button
                type="button"
                onClick={() => setStepLock(trackId, step, undefined)}
                className="text-[9px] text-amber-400 hover:text-amber-200"
              >
                clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
            {(
              [
                ["Filter", "filterFreq", track.effects.filterFreq, 200, 20000] as const,
                ["Drive", "driveAmount", track.effects.driveAmount, 0, 1] as const,
                ["Delay", "delayWet", track.effects.delayWet, 0, 1] as const,
                ["Reverb", "reverbWet", track.effects.reverbWet, 0, 1] as const,
              ] as const
            ).map(([label, key, trackDefault, min, max]) => {
              const locked = stepLock?.[key];
              const isLocked = locked !== undefined;
              return (
                <div key={key}>
                  <div className="flex items-center justify-between">
                    <label className={`text-[9px] ${isLocked ? "text-amber-300" : "text-muted"}`}>
                      {label}
                    </label>
                    <button
                      type="button"
                      className={`text-[8px] px-1 rounded ${isLocked ? "text-amber-300 bg-amber-300/10" : "text-muted/50"}`}
                      onClick={() => {
                        if (isLocked) {
                          const next = { ...(stepLock ?? {}) };
                          delete next[key];
                          setStepLock(trackId, step, Object.keys(next).length > 0 ? next : undefined);
                        } else {
                          setStepLock(trackId, step, { ...(stepLock ?? {}), [key]: trackDefault });
                        }
                      }}
                    >
                      {isLocked ? "on" : "off"}
                    </button>
                  </div>
                  {isLocked && (
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={(max - min) / 200}
                      value={locked}
                      onChange={(e) =>
                        setStepLock(trackId, step, {
                          ...(stepLock ?? {}),
                          [key]: parseFloat(e.target.value),
                        })
                      }
                      className="w-full h-1 appearance-none rounded-full cursor-pointer"
                      style={{ accentColor: "#f59e0b" }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
