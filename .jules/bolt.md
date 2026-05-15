## 2025-05-15 - Zustand Subscription Redundancy in Audio Engines
**Learning:** In applications using Zustand and high-frequency updates (like a sequencer's `currentStep`), `store.subscribe` callbacks fire for every state change. Without manual reference-equality guards, expensive audio engine updates (Tone.js setters, node swapping) run on every tick, even if no audio parameters changed.
**Action:** Always implement `if (state.part === prevPart) return;` guards in store subscriptions within `useAudioEngine.ts` to isolate playback ticks from parameter updates.

## 2025-05-15 - Write-time Invariants for Read-time Speed
**Learning:** Sorting arrays like automation points during every interpolation call (once per step per lane) is O(N log N) inside a high-frequency loop.
**Action:** Enforce the sorted invariant at the store level (during `add`/`update`/`load`) to allow read-time consumers to operate in O(log N) or O(N) without cloning or re-sorting.
