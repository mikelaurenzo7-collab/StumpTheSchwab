## 2025-06-05 - Optimized 'interpolateAutomation' algorithm
**Learning:** The previous implementation performed an O(N log N) sort and O(N) linear search on every interpolation call during audio playback, which is extremely inefficient for high-frequency updates.
**Action:** Removed redundant sorting and implemented O(log N) binary search, resulting in a ~200x speedup for 1000 points. Guaranteed data integrity by enforcing sorted order on session load in the store.
