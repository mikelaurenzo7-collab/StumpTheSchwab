
## 2026-07-08 - [WebGL Allocation Optimization]
**Learning:** High-frequency WebGL render loops in React (like spectrum visualizers) often suffer from GC churn due to per-frame allocations of matrices and attribute buffers. Converting TypedArrays to standard arrays (e.g., via `Array.from`) is particularly expensive in these paths.
**Action:** Always use persistent `useRef` buffers for matrices and attribute data in high-frequency loops. Refactor utility functions (`perspective`, `lookAt`) to support in-place updates via an `out` parameter to eliminate allocation overhead.
