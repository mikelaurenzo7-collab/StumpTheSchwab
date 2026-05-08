## 2026-05-08 - Redundant Tone.js AudioParam updates
**Learning:** Store subscriptions in 'src/lib/useAudioEngine.ts' that map to imperative Audio APIs (like Tone.js) can cause significant performance overhead if they trigger on every state change (e.g., currentStep updates) without equality guards. Even if the value hasn't changed, setting an AudioParam's '.value' can trigger internal recalculations or thread synchronization in the audio engine.
**Action:** Always implement manual equality guards (using 'useRef' or local variables within 'useEffect') to ensure AudioParam updates only occur when the source state value has actually changed. Use typed arrays (like 'Float32Array') for efficient storage of previous per-track values.

## 2026-05-08 - Guard placement in high-frequency subscriptions
**Learning:** When implementing equality guards in complex store subscriptions, placing the update of the 'previous' tracking variable prematurely (or inside partial branches) can lead to functional regressions where subsequent dependent updates are skipped.
**Action:** Always place the tracking variable update at the very end of the loop or block, after all imperative side effects have been successfully executed. Use 'early return' patterns to clearly separate the guard logic from the execution logic.
