## 2025-05-20 - [Zustand Subscription Guards]
**Learning:** In projects using global state with high-frequency updates (like a sequencer's `currentStep`), store subscriptions in pure JS logic (non-React) will fire on every change. Without manual equality guards, this leads to redundant work in the audio thread, such as re-applying the same values to Tone.js AudioParams.
**Action:** Always implement reference checks (e.g., `state.tracks === lastTracks`) in `subscribe` callbacks to ensure expensive audio engine updates only occur when relevant state actually changes.
