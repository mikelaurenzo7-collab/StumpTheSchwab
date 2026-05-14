## 2025-05-15 - Redundant Tone.js updates in high-frequency store subscriptions
**Learning:** In a Zustand + Tone.js architecture, store subscriptions that don't use selective state or equality guards will hammer the audio thread with redundant `setValueAtTime` calls on every sequencer step (e.g., whenever `currentStep` changes), even if the relevant parameter (like volume or BPM) hasn't changed.
**Action:** Always implement local tracking variables (e.g., `prevBpm`, `prevTracks`) and deep/shallow equality checks within `useEngineStore.subscribe` to skip unnecessary AudioParam updates.

## 2025-05-15 - Hot path bottleneck: Redundant sorting in `interpolateAutomation`
**Learning:** The `interpolateAutomation` function is called for every lane on every step. Calling `sort()` inside it is O(N log N) per call. Since automation points are naturally ordered by time in this app's UI, enforcing the sort during state transitions (add/update/load) allows the hot path to remain O(N).
**Action:** Move sorting logic out of high-frequency consumers and into state mutators or loaders.
