export type RootNote = "C" | "C#" | "D" | "D#" | "E" | "F" | "F#" | "G" | "G#" | "A" | "A#" | "B";

export type ScaleType =
  | "chromatic"
  | "major"
  | "minor"
  | "harmonicMinor"
  | "melodicMinor"
  | "dorian"
  | "mixolydian"
  | "phrygian"
  | "lydian"
  | "pentatonicMajor"
  | "pentatonicMinor"
  | "blues"
  | "wholeTone"
  | "diminished";

export const ROOT_NOTES: readonly RootNote[] = [
  "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B",
];

export const SCALE_TYPES: readonly { value: ScaleType; label: string; mood: string }[] = [
  { value: "chromatic", label: "Chromatic", mood: "all notes" },
  { value: "major", label: "Major", mood: "bright, happy" },
  { value: "minor", label: "Minor", mood: "dark, emotional" },
  { value: "harmonicMinor", label: "Harmonic Min", mood: "exotic, tense" },
  { value: "melodicMinor", label: "Melodic Min", mood: "jazz, smooth" },
  { value: "dorian", label: "Dorian", mood: "soulful, chill" },
  { value: "mixolydian", label: "Mixolydian", mood: "bluesy, funky" },
  { value: "phrygian", label: "Phrygian", mood: "dark, flamenco" },
  { value: "lydian", label: "Lydian", mood: "dreamy, floating" },
  { value: "pentatonicMajor", label: "Penta Maj", mood: "safe, bright" },
  { value: "pentatonicMinor", label: "Penta Min", mood: "safe, moody" },
  { value: "blues", label: "Blues", mood: "gritty, raw" },
  { value: "wholeTone", label: "Whole Tone", mood: "surreal, hazy" },
  { value: "diminished", label: "Diminished", mood: "tension, suspense" },
];

const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  melodicMinor: [0, 2, 3, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  pentatonicMajor: [0, 2, 4, 7, 9],
  pentatonicMinor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  wholeTone: [0, 2, 4, 6, 8, 10],
  diminished: [0, 2, 3, 5, 6, 8, 9, 11],
};

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

const FLAT_TO_SHARP: Record<string, string> = {
  Db: "C#", Eb: "D#", Fb: "E", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B",
};

function normalizeNoteName(note: string): string {
  const name = note.slice(0, -1);
  const octave = note.slice(-1);
  const normalized = FLAT_TO_SHARP[name] ?? name;
  return `${normalized}${octave}`;
}

function noteToMidi(note: string): number {
  const norm = normalizeNoteName(note);
  const name = norm.slice(0, -1);
  const octave = parseInt(norm.slice(-1), 10);
  const idx = NOTE_NAMES.indexOf(name as (typeof NOTE_NAMES)[number]);
  if (idx === -1 || isNaN(octave)) return -1;
  return (octave + 1) * 12 + idx;
}

function midiToNote(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const idx = midi % 12;
  return `${NOTE_NAMES[idx]}${octave}`;
}

function notePitchClass(note: string): number {
  const norm = normalizeNoteName(note);
  const name = norm.slice(0, -1);
  const idx = NOTE_NAMES.indexOf(name as (typeof NOTE_NAMES)[number]);
  return idx === -1 ? 0 : idx;
}

export function getScalePitchClasses(root: RootNote, scale: ScaleType): Set<number> {
  const rootIdx = ROOT_NOTES.indexOf(root);
  const intervals = SCALE_INTERVALS[scale];
  return new Set(intervals.map((i) => (rootIdx + i) % 12));
}

export function isNoteInScale(note: string, root: RootNote, scale: ScaleType): boolean {
  if (scale === "chromatic") return true;
  const pc = notePitchClass(note);
  return getScalePitchClasses(root, scale).has(pc);
}

export function isNoteRoot(note: string, root: RootNote): boolean {
  return notePitchClass(note) === ROOT_NOTES.indexOf(root);
}

export function snapNoteToScale(note: string, root: RootNote, scale: ScaleType): string {
  if (scale === "chromatic") return note;
  if (isNoteInScale(note, root, scale)) return note;

  const midi = noteToMidi(note);
  if (midi < 0) return note;

  const classes = getScalePitchClasses(root, scale);

  for (let offset = 1; offset <= 6; offset++) {
    const down = midi - offset;
    const up = midi + offset;
    if (down >= 0 && classes.has(down % 12)) return midiToNote(down);
    if (up <= 127 && classes.has(up % 12)) return midiToNote(up);
  }
  return note;
}

export function getScaleLabel(root: RootNote, scale: ScaleType): string {
  const info = SCALE_TYPES.find((s) => s.value === scale);
  return `${root} ${info?.label ?? scale}`;
}

export function getScaleNotesForAI(root: RootNote, scale: ScaleType): string {
  if (scale === "chromatic") return "chromatic (all notes)";
  const classes = getScalePitchClasses(root, scale);
  const names = [...classes].sort((a, b) => a - b).map((pc) => NOTE_NAMES[pc]);
  return `${root} ${SCALE_TYPES.find((s) => s.value === scale)?.label ?? scale}: ${names.join(", ")}`;
}
