## 2026-06-27 - PianoRoll Render Cascades
**Learning:** The PianoRoll component followed the same anti-pattern as StepSequencer, subscribing to `currentStep` at the top level and causing 600+ cells to re-render on every sequencer tick.
**Action:** Apply the same granular subscription pattern (`s => s.currentStep === index`) to PianoRoll leaf components (NoteCell, PianoRollStepMarker) and use selective selectors for track data to isolate high-frequency updates.
