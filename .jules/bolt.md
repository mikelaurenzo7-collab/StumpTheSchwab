## 2026-08-03 - Re-introducing High-Frequency Automation Engine Binary Search and Allocation-free Checks

**Learning:** During codebase merges or refactoring, high-frequency execution paths like `interpolateAutomation` in `src/lib/useAudioEngine.ts` can revert to inefficient O(N log N) sorting and O(N) linear scans. This causes severe CPU overhead and GC/memory pressure because the sequencer runs this function on every active lane at every tick.
Additionally, the UI's `drawCurve` function in `src/components/AutomationEditor.tsx` performs redundant array cloning and sorting on every draw frame. Since the application state store already enforces sorted points on writes, we can bypass the expensive sort in both areas with a simple, allocation-free, O(N) sorted-check loop. When a search is needed, a manual O(log N) binary search segment lookup completely avoids array copies.

**Action:** Always verify if high-frequency loops are using pre-allocated/pre-sorted state. Apply the allocation-free sorted-check first before falling back to any array copy or sort, and implement a custom zero-allocation binary search loop for high-frequency interpolation lookups.
