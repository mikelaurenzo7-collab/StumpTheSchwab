## 2026-07-05 - Audio Engine Optimization
**Learning:** High-frequency functions in the audio engine (like automation interpolation) must avoid memory allocations and expensive operations like `sort()`. Redundant Zustand subscriptions without equality guards cause massive CPU churn when high-frequency state (like `currentStep`) updates.
**Action:** Always maintain sorted data at the store level and use binary search (O(log N)) for high-frequency lookups. Implement manual reference-equality checks in store subscriptions to isolate expensive Web Audio updates from rapid playback state changes.
