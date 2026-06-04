
## 2026-06-04 - O(log N) Automation Interpolation
**Learning:** The audio engine's 'interpolateAutomation' was performing a full sort and linear search on every call within the high-frequency playback loop (every step). This O(N log N) + O(N) cost scales poorly with automation point density.
**Action:** Enforce sorted invariant in the store (actions + loadSession) and use binary search (O(log N)) in the interpolator. This yielded ~40x-350x performance gains in benchmarks.
