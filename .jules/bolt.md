## 2025-05-23 - CSS-Driven Playhead Highlighting
**Learning:** For high-frequency UI updates like a sequencer playhead, even memoized React components can introduce significant overhead due to VDOM creation and comparison. Moving the highlighting logic to CSS (using `data-` attributes and CSS selectors) and updating the DOM directly via a store subscription bypasses the React render cycle entirely for the main grid.
**Action:** Use CSS-driven state for "follow" or "metering" UI elements that update at >= 10Hz.

## 2025-05-23 - Zustand 5 Targeted Subscriptions
**Learning:** In Zustand 5, calling `subscribe` with a selector and equality function (e.g., `store.subscribe(selector, callback)`) requires the `subscribeWithSelector` middleware to be explicitly added to the store definition. Without it, TypeScript will throw an "Expected 1 arguments, but got 2" error because the base `subscribe` only accepts a single listener for the entire state.
**Action:** Always wrap the engine store in `subscribeWithSelector` if targeted, out-of-render-cycle updates are needed.
