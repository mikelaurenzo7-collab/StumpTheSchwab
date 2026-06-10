## 2025-05-15 - [Automation Interpolation Optimization]
**Learning:** The 'interpolateAutomation' function was a significant bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call. In a high-frequency audio engine loop, this leads to massive CPU churn.
**Action:** Always maintain sorted data at the store level and use binary search (O(log N)) for lookups in performance-critical paths. Avoid array allocations ([...points]) inside loops.
