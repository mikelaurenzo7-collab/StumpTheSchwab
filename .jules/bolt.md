## 2026-05-24 - Stabilized Mixer dependencies
**Learning:** Store subscriptions that provide a large, high-frequency array (like `tracks`) cause child components to re-render even if they only need a subset of the metadata. `useMemo` with the whole array as a dependency is often a trap.
**Action:** Use a stable metadata hash string derived from only the fields required for the memoized value. This allows the dependency array to remain stable while other fields in the objects (like sequencer steps) change.
