## 2025-05-15 - Optimize automation interpolation
**Learning:** The 'interpolateAutomation' function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the audio loop. Audio-rate path code must avoid memory allocations and expensive operations.
**Action:** Maintain sorted data at the store level and use binary search (O(log N)) for lookups in high-frequency paths.
