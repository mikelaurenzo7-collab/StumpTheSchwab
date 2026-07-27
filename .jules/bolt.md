## 2026-07-27 - [Automation Interpolation Optimization]
**Learning:** Found that `interpolateAutomation` inside the audio engine high-frequency loop was performing redundant clone-and-sort steps (`[...points].sort()`) on every single clock tick callback, causing major CPU churn and garbage collection pressure, as well as an O(N) linear search.
**Action:** Re-implemented `interpolateAutomation` with an O(N) allocation-free sorted checker helper `isSorted`. By confirming array sortedness first, we bypass the clone-and-sort steps entirely. Further optimized lookup to O(log N) binary search.
