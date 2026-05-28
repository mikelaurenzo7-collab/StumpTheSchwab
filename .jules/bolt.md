## 2025-05-15 - Audio Engine Subscription Bottleneck
**Learning:** The global store subscription in `useAudioEngine` was executing expensive Web Audio updates (AudioParam assignments) on every `currentStep` change (every 1/16th note). Adding reference-equality guards (e.g., `state.tracks === lastTracks`) prevents this churn when only the playhead moves.
**Action:** Always wrap store subscriptions in audio/render loops with equality guards for the specific state slices they consume.
