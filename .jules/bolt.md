## 2025-05-15 - Zero-allocation automation interpolation
**Learning:** High-frequency functions in the audio engine (like automation interpolation) can cause significant CPU churn and GC pressure if they perform array copies and sorting on every call ($O(N \log N)$ complexity).
**Action:** Always maintain sorted data at the store level and use binary search ($O(\log N)$) in the audio playback loop with zero memory allocations to ensure smooth audio performance.
