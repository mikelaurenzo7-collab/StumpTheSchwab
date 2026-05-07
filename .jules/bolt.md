## 2025-05-22 - [Audio Engine Synchronization]
**Learning:** Store subscriptions that sync state to imperative APIs (like Tone.js) trigger on every state update. In a sequencer app, the frequent 'currentStep' updates cause these to fire constantly, leading to thousands of redundant Web Audio API calls.
**Action:** Always implement manual equality guards within the 'subscribe' callback to ensure hardware/imperative updates only occur when relevant data changes.
