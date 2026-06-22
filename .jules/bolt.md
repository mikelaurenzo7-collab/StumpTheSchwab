## 2026-06-22 - Optimized high-frequency sequencer re-renders
**Learning:** High-frequency UI updates like a sequencer playhead cause massive CPU overhead if subscribed at the top of a large component tree (like a 16-track grid). Granular Zustand selectors `(s) => s.currentStep === index` in leaf-node components effectively isolate these updates.
**Action:** Always move high-frequency state subscriptions (currentStep, playbackTime, etc.) into the smallest possible leaf components to prevent full-grid render cascades.
