## 2025-05-15 - Optimized Automation Interpolation
**Learning:** The 'interpolateAutomation' function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the audio loop.
**Action:** Always maintain sorted data at the store level (enforced in 'loadSession', 'addAutomationPoint', and 'updateAutomationPoint') and use binary search (O(log N)) for lookups with zero array allocations in high-frequency paths.
