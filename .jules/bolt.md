## 2025-05-29 - Automation Path Optimization
**Learning:** High-frequency audio loops (like the 1/16th note step sequence) should avoid non-linear operations like sorting or array cloning. Moving sorting to the "write" path (when data is updated in the store) ensures an $O(1)$ or $O(N)$ read path instead of $O(N \log N)$.
**Action:** Always verify that the "read" path in audio/graphics engines relies on invariants maintained by the data store. Enforce these invariants at every modification site (add, update, delete, load).
