## 2026-06-22 - Granular Playhead Subscriptions
**Learning:** High-frequency UI updates like a sequencer playhead (e.g., 'currentStep') cause massive CPU overhead and render cascades if subscribed at the top of a large component tree.
**Action:** Use granular Zustand selectors (e.g., 's => s.currentStep === index') inside leaf-node components to isolate updates. Stabilize event handlers by passing identifying props (trackId, stepIdx) to avoid inline arrow functions in render loops.
