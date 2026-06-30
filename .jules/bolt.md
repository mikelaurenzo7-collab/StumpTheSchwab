## 2025-05-15 - [Automation Interpolation Bottleneck]
**Learning:** The 'interpolateAutomation' function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the audio loop. This caused significant CPU churn and unnecessary memory allocations (via array spreads) at a high frequency.
**Action:** Always maintain sorted data at the store level (e.g., in 'addAutomationPoint', 'updateAutomationPoint', and 'loadSession') and use binary search (O(log N)) for lookups with zero array allocations in high-frequency audio or animation paths.
