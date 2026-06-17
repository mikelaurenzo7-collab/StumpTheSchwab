## 2025-05-15 - [Automation Interpolation Optimization]
**Learning:** The `interpolateAutomation` function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the audio loop. High-frequency audio-rate functions must avoid memory allocations and expensive operations.
**Action:** Always maintain sorted data at the store level and use binary search ($O(log N)$) for lookups with zero array allocations in the audio callback path.
