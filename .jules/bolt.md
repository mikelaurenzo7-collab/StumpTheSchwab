## 2025-05-15 - Component Memoization and Stable Callbacks
**Learning:** When optimizing components with list-based children (e.g., `AutomationLaneItem` in `AutomationEditor`), ensure event handlers passed as props are stabilized with `useCallback` in the parent. Inline arrow functions break `React.memo` by creating new function references on every render, negating the benefits of memoization.
**Action:** Always check if children are memoized and if props being passed to them are stable (primitive, memoized, or static).
