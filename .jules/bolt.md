## 2025-05-15 - Optimizing High-Frequency Playback Paths
**Learning:** In a Tone.js + Zustand architecture, store subscriptions fire on every sequencer step (currentStep change). Re-applying AudioParam values or effect settings on every step, even if unchanged, consumes unnecessary CPU. Using simple hashes (joined strings or JSON.stringify for small objects) for dirty checking within these subscriptions significantly reduces the load on the audio thread.

**Action:** Always implement equality guards in audio engine subscriptions that are sensitive to 'currentStep' or 'tick' updates. Ensure data is pre-sorted in the store to allow O(N) or better processing in the hot playback loop.
