# Bolt's Journal

Critical performance learnings only.

## 2026-07-24 - Zero-Allocation Binary Search in High-Frequency Audio Loop
**Learning:** In high-frequency paths like the audio step scheduler callback (which fires every 1/16th note during playback), any array allocation (e.g., cloning via `[...points]`) and inline `.sort()` call creates massive garbage collection churn and main-thread CPU spikes. Even if the state store guarantees that the points are kept sorted, a defensive clone-and-sort in helper functions like `interpolateAutomation` introduces a heavy performance penalty.
**Action:** Always employ a fast, O(N) allocation-free sorted check to bypass sorting and copying when the store is already in a sorted invariant (which is the case 99.9% of the time). In addition, use an O(log N) binary search instead of linear scan to find active segments inside the audio callback, ensuring zero object/array allocations on the hot path.
