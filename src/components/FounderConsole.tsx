"use client";

import { useMemo } from "react";
import { APP_IDENTITY } from "@/lib/appIdentity";
import { PATTERN_LABELS, useEngineStore, type FounderMove, type FuturePass } from "@/store/engine";
import { useUiStore } from "@/store/ui";

function focusTab(tab: string) {
  window.dispatchEvent(new CustomEvent("sts-focus-tab", { detail: tab }));
}

function pct(value: number) {
  return `${Math.round(value * 100)}%`;
}

const GENIUS_MOVES: Array<{ id: FounderMove; title: string; detail: string }> = [
  { id: "ghosts", title: "Ghost the pocket", detail: "Adds hats, perc, probability, and micro-timing without changing slots." },
  { id: "drop", title: "Print a drop", detail: "Writes a harder variation to the next pattern slot and chains it." },
  { id: "breakdown", title: "Cut a break", detail: "Carves a sparse tension pattern into the next slot and enables song mode." },
];

const FUTURE_PASSES: Array<{ id: FuturePass; title: string; detail: string }> = [
  { id: "lowEnd", title: "Low-end lock", detail: "Centers kick/bass, sidechains bass, tightens width, and protects the master." },
  { id: "air", title: "Air architecture", detail: "Opens hats, widens accents, and adds timed space around the groove." },
  { id: "live", title: "Human current", detail: "Adds velocity drift, probability, and tiny timing offsets to active hits." },
  { id: "translation", title: "Translation master", detail: "Tames low buildup, mono-locks the foundation, and sets a streaming-safe master." },
];

export function FounderConsole() {
  const bpm = useEngineStore((s) => s.bpm);
  const swing = useEngineStore((s) => s.swing);
  const totalSteps = useEngineStore((s) => s.totalSteps);
  const currentPattern = useEngineStore((s) => s.currentPattern);
  const patterns = useEngineStore((s) => s.patterns);
  const tracks = useEngineStore((s) => s.tracks);
  const chain = useEngineStore((s) => s.chain);
  const songMode = useEngineStore((s) => s.songMode);
  const scenes = useEngineStore((s) => s.scenes);
  const master = useEngineStore((s) => s.master);
  const addToChain = useEngineStore((s) => s.addToChain);
  const setSongMode = useEngineStore((s) => s.setSongMode);
  const humanize = useEngineStore((s) => s.humanize);
  const applyFounderMove = useEngineStore((s) => s.applyFounderMove);
  const applyFuturePass = useEngineStore((s) => s.applyFuturePass);
  const setGeneratorOpen = useUiStore((s) => s.setGeneratorOpen);

  const current = patterns[currentPattern];
  const currentAutomation = current?.automation;
  const currentMacros = current?.macros;

  const session = useMemo(() => {
    const hitCount = tracks.reduce((sum, track) => sum + track.steps.filter((v) => v > 0).length, 0);
    const activeTracks = tracks.filter((track) => track.steps.some((v) => v > 0)).length;
    const density = tracks.length > 0 && totalSteps > 0 ? hitCount / (tracks.length * totalSteps) : 0;
    const muted = tracks.filter((track) => track.muted).length;
    const soloed = tracks.filter((track) => track.solo).length;
    const fxEnabled = tracks.reduce(
      (sum, track) =>
        sum +
        Number(track.effects.filterOn) +
        Number(track.effects.driveOn) +
        Number(track.effects.delayOn) +
        Number(track.effects.reverbOn) +
        Number(track.effects.bitCrushOn) +
        Number(track.effects.chorusOn) +
        Number(track.effects.sidechainOn) +
        Number(track.effects.panLfoOn) +
        Number(track.effects.modLfoOn),
      0
    );
    const automation = currentAutomation?.filter((lane) => lane.enabled).length ?? 0;
    const macros = currentMacros?.length ?? 0;

    const readiness = Math.min(
      100,
      Math.round(
        (activeTracks >= 4 ? 24 : activeTracks * 6) +
          (density > 0.08 && density < 0.42 ? 18 : density > 0 ? 9 : 0) +
          (chain.length >= 4 ? 22 : chain.length * 5) +
          (automation > 0 || macros > 0 ? 14 : 0) +
          (master.limiterOn ? 10 : 0) +
          (songMode ? 12 : 0)
      )
    );

    return { hitCount, activeTracks, density, muted, soloed, fxEnabled, automation, macros, readiness };
  }, [chain.length, currentAutomation, currentMacros, master.limiterOn, songMode, totalSteps, tracks]);

  const directives = useMemo(() => {
    const next: Array<{ title: string; detail: string; action: string; onClick: () => void }> = [];
    if (session.hitCount === 0) {
      next.push({
        title: "Start the record",
        detail: "The current pattern is empty. Generate a seed or paint the first hits.",
        action: "Open generator",
        onClick: () => setGeneratorOpen(true),
      });
    }
    if (chain.length < 4) {
      next.push({
        title: "Turn the loop into a song",
        detail: "Add at least four chain slots so the idea has intro, lift, drop, and exit.",
        action: "Arrange",
        onClick: () => focusTab("arrange"),
      });
    }
    if (session.automation === 0 && session.macros === 0) {
      next.push({
        title: "Add movement",
        detail: "No active automation or macros on this pattern yet. Give the loop a performance arc.",
        action: "Macros",
        onClick: () => focusTab("macros"),
      });
    }
    if (!master.limiterOn) {
      next.push({
        title: "Protect the master",
        detail: "Enable a master safety path before export or loud performance work.",
        action: "Mix",
        onClick: () => focusTab("mix"),
      });
    }
    if (next.length === 0) {
      next.push({
        title: "Ship a bounce",
        detail: "The session has pattern content, arrangement shape, movement, and master protection.",
        action: "Open mix",
        onClick: () => focusTab("mix"),
      });
    }
    return next.slice(0, 3);
  }, [chain.length, master.limiterOn, session.automation, session.hitCount, session.macros, setGeneratorOpen]);

  return (
    <section className="panel rounded-lg border-accent/35 p-3 shadow-accent-soft">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <h2 className="text-[12px] font-bold tracking-tight text-foreground">Founder console</h2>
          <p className="mt-0.5 text-[10px] text-muted">{APP_IDENTITY.founderRole}</p>
        </div>
        <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-accent">{APP_IDENTITY.founder}</span>
      </div>

      <div className="rounded-lg border border-accent/25 bg-accent/5 p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">Session read</div>
            <p className="mt-1 text-[11px] leading-relaxed text-soft">{APP_IDENTITY.takeoverNote}</p>
          </div>
          <div className="shrink-0 rounded-xl border border-border bg-background-2 px-3 py-2 text-center">
            <div className="text-xl font-black tabular-nums text-foreground">{session.readiness}</div>
            <div className="text-[8px] font-bold uppercase tracking-[0.18em] text-muted">ready</div>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Metric label="Pattern" value={`${PATTERN_LABELS[currentPattern]} · ${current?.name ?? "Untitled"}`} />
        <Metric label="Tempo" value={`${bpm} BPM · ${pct(swing)} swing`} />
        <Metric label="Density" value={`${session.hitCount} hits · ${pct(session.density)}`} />
        <Metric label="Tracks" value={`${session.activeTracks}/${tracks.length} active`} />
        <Metric label="Song" value={`${chain.length} slots · ${songMode ? "on" : "off"}`} />
        <Metric label="Motion" value={`${session.automation} lanes · ${session.macros} macros`} />
        <Metric label="FX" value={`${session.fxEnabled} enabled`} />
        <Metric label="State" value={`${session.muted} muted · ${session.soloed} solo`} />
      </div>

      <div className="mt-3 rounded-lg border border-accent/20 bg-background-2 p-2">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-accent">Genius moves</div>
          <div className="text-[9px] text-muted">{scenes.length} scenes saved</div>
        </div>
        <div className="space-y-1.5">
          {GENIUS_MOVES.map((move) => (
            <button
              key={move.id}
              onClick={() => applyFounderMove(move.id)}
              className="group w-full rounded-md border border-border bg-surface-2 p-2 text-left hover:border-accent/45 hover:bg-accent/5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-foreground">{move.title}</span>
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted group-hover:text-accent">Apply</span>
              </div>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{move.detail}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-cyan/20 bg-cyan/5 p-2">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-cyan">Future mix passes</div>
          <div className="text-[9px] text-muted">sound, space, feel</div>
        </div>
        <div className="grid gap-1.5">
          {FUTURE_PASSES.map((pass) => (
            <button
              key={pass.id}
              onClick={() => applyFuturePass(pass.id)}
              className="group rounded-md border border-border bg-surface-2 p-2 text-left hover:border-cyan/45 hover:bg-cyan/5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-foreground">{pass.title}</span>
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted group-hover:text-cyan">Apply</span>
              </div>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{pass.detail}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {directives.map((directive, index) => (
          <div key={directive.title} className="rounded-lg border border-border bg-surface-2 p-2">
            <div className="flex items-start gap-2">
              <span className="font-mono text-[10px] text-accent">0{index + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-foreground">{directive.title}</div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{directive.detail}</p>
              </div>
              <button onClick={directive.onClick} className="button-secondary rounded-md px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em]">
                {directive.action}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => setGeneratorOpen(true)} className="button-primary rounded-lg px-2 py-2 text-[10px] font-bold uppercase tracking-[0.16em]">
          Generate seed
        </button>
        <button onClick={() => addToChain(currentPattern)} className="button-secondary rounded-lg px-2 py-2 text-[10px] font-bold uppercase tracking-[0.16em]">
          Add to chain
        </button>
        <button onClick={() => setSongMode(!songMode)} className="button-secondary rounded-lg px-2 py-2 text-[10px] font-bold uppercase tracking-[0.16em]">
          Song {songMode ? "off" : "on"}
        </button>
        <button onClick={() => humanize(null, 0.12)} className="button-secondary rounded-lg px-2 py-2 text-[10px] font-bold uppercase tracking-[0.16em]">
          Humanize 12%
        </button>
      </div>

      <div className="mt-3 rounded-md border border-cyan/20 bg-cyan/5 p-2 text-[10px] leading-relaxed text-muted">
        {APP_IDENTITY.manifesto.join(" ")}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-surface-2 p-2">
      <div className="text-[8px] font-bold uppercase tracking-[0.18em] text-muted">{label}</div>
      <div className="mt-1 truncate text-[11px] font-semibold text-soft" title={value}>{value}</div>
    </div>
  );
}
