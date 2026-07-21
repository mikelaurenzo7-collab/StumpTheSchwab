## 2026-07-21 - [Audio Loop Automation Bottleneck]
**Learning:** The `interpolateAutomation` helper in the high-frequency audio engine loop was performing array copies `[...points]` and `$O(N \log N)$` sorting/linear search on every sequencer step tick. This causes high CPU churn and can lead to audio dropouts on complex tracks.
**Action:** Always check if automation points are already sorted using an in-place `$O(N)$` allocation-free check, and perform an `$O(\log N)$` binary search to find the active segment instead of looping linearly.
