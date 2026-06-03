
## 2025-05-15 - O(log N) Automation Interpolation
**Learning:** The audio engine's `interpolateAutomation` was sorting points on every call (hundreds of times per second) and using a linear scan. Since the store already maintains points in a sorted state, these operations were redundant and expensive.
**Action:** Removed redundant sorting and implemented binary search for segment lookup in the audio playback hot path. Guaranteed sorted state in `loadSession` for safety.
