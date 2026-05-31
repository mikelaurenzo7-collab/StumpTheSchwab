## 2025-05-15 - Redundant Automation Sorting
**Learning:** The `interpolateAutomation` function in `src/lib/useAudioEngine.ts` was performing an O(N log N) sort and an O(N) linear search on every call during playback. Since the engine store already maintains automation points in a sorted state, the sort was redundant.
**Action:** Remove redundant sort calls in high-frequency audio paths and utilize binary search (O(log N)) for point lookup to minimize CPU and GC churn.
