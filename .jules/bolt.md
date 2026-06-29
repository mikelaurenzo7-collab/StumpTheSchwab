## 2026-06-27 - High-frequency sequencer state optimization
**Learning:** Subscribing to high-frequency state (like 'currentStep') at the top-level of a large component (StepSequencer, PianoRoll) causes full-grid re-renders on every clock tick, creating massive CPU churn.
**Action:** Always push high-frequency state subscriptions down to the leaf nodes (StepCell, NoteCell) using granular selectors (s => s.currentStep === stepIdx) to isolate updates and keep the main grid stable.
