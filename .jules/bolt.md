## 2025-05-15 - [Automation Interpolation Optimization]
**Learning:** The 'interpolateAutomation' function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the audio loop. To optimize high-frequency paths, always maintain sorted data at the store level and use binary search (O(log N)) for lookups with zero array allocations.
**Action:** Always maintain sorted data at the store level (verified in 'loadSession', 'addAutomationPoint', and 'updateAutomationPoint') and use binary search (O(log N)) for lookups in the audio-rate path.
