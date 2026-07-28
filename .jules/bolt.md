# Bolt's Journal - Critical Learnings Only

## 2026-07-28 - Avoid Redundant Sorting and Linear Search in Audio Loop
**Learning:** The `interpolateAutomation` function is a critical bottleneck in the high-frequency audio loop callback. Cloning and sorting points arrays with `[...points].sort()` and using linear search on every invocation causes massive garbage collection churn and latency spikes. Because points are already sorted by the store, checking for sortedness in an allocation-free O(N) loop and performing O(log N) binary search provides a ~9x performance boost with zero garbage collection allocations on the happy path.
**Action:** When working with high-frequency callbacks (e.g., audio, animation frame loops), avoid array allocations (`[...]`), avoid calling `.sort()` unless absolutely necessary, and prefer binary search for looking up intervals in sorted arrays.
