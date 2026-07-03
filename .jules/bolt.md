## 2025-05-15 - Optimized automation interpolation
**Learning:** The 'interpolateAutomation' function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the high-frequency audio loop.
**Action:** Always maintain sorted data at the store level (verified in 'loadSession', 'addAutomationPoint', and 'updateAutomationPoint') and use binary search (O(log N)) for lookups with zero array allocations in high-frequency paths.
