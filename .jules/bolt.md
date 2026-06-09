## 2025-05-15 - Granular Sequencer Subscriptions
**Learning:** Subscribing to high-frequency state like `currentStep` at the top level of a large grid component (e.g., `StepSequencer`) triggers a full re-render of all rows and cells on every tick. This causes O(N*M) component evaluations per beat.
**Action:** Isolate high-frequency state in granular leaf components (`PlayheadStatus`, `StepMarker`) and use selective Zustand selectors (`s => s.currentStep === index`) in memoized components (`StepCell`) to reduce re-render complexity to O(1) or O(Rows) per tick.
