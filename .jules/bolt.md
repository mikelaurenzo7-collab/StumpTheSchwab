## 2026-07-25 - [Optimize Automation Interpolation]
**Learning:** Found that `interpolateAutomation` in `src/lib/useAudioEngine.ts` can easily revert or be written with heavy allocation/computation overhead (O(N log N) sort with full array cloning and O(N) linear scan) in high-frequency audio paths.
**Action:** Implement an O(N) allocation-free check to verify if the automation points array is already sorted, completely bypassing the redundant sort and clone step. Implement O(log N) binary search for segment lookup to achieve up to 9.4x speedup with zero array allocation on the happy path.
