## 2025-05-23 - Audio Engine Redundant Updates
**Learning:** Store subscriptions in `useAudioEngine` were firing on every playback step (due to `currentStep` updates) even when the relevant audio parameters (volume, FX, BPM) hadn't changed. This caused thousands of redundant AudioParam sets per minute.
**Action:** Always add equality checks to store subscriptions in `useAudioEngine` to skip redundant updates during playback.
