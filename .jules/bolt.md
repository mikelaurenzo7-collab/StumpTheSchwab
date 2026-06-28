## 2025-05-15 - Redundant O(N log N) Sorting in Audio Loop
**Learning:** The 'interpolateAutomation' function was a major bottleneck because it performed O(N log N) sorting and O(N) linear searching on every call in the audio loop. To optimize high-frequency paths, always maintain sorted data at the store level (verified in 'loadSession', 'addAutomationPoint', and 'updateAutomationPoint') and use binary search (O(log N)) for lookups with zero array allocations.
**Action:** Move sorting and allocation logic out of high-frequency loops; use binary search for sorted array lookups.

## 2025-05-15 - Redundant Web Audio Engine Synchronization
**Learning:** The audio engine synchronization in 'useAudioEngine' was a major bottleneck because it subscribed to the global store without guards, executing hundreds of AudioParam assignments every 1/16th note as 'currentStep' changed. Manual reference-equality checks (e.g., state.tracks === lastTracks) are mandatory to isolate expensive Web Audio updates from high-frequency playback state.
**Action:** Implement reference-equality guards in all Zustand store subscriptions that bridge to Web Audio parameters.

## 2025-05-15 - Stale Tracking Variables in Subscription Guards
**Learning:** When using manual equality guards in Zustand's `.subscribe` inside a React `useEffect` closure, tracking variables (e.g., `prevBpm`) must be updated *inside* the specific block that applies the side effect. If updated outside or globally for the subscription, it can create stale state synchronization issues where the side effect is correctly applied once but subsequent legitimate changes are blocked.
**Action:** Update tracking variables granularly within their specific change-detection blocks to ensure reliable synchronization.
