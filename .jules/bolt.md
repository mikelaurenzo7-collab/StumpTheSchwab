## 2025-05-15 - [Redundant Tone.js Updates during Playback]
**Learning:** High-frequency state updates like `currentStep` (which can fire 16-64 times per bar) trigger all subscriptions in `useAudioEngine.ts`. Without manual reference or value equality guards, this causes Tone.js AudioParams and LFOs to be re-updated constantly, even if the relevant settings haven't changed. This adds significant CPU overhead and can cause audio artifacts (zipper noise/clicks) depending on the parameter.
**Action:** Always implement manual equality guards in `useAudioEngine.ts` subscriptions. For Mixer and per-track Effects, check `state.tracks === prevTracks`. For BPM/Swing, check value equality.

## 2025-05-15 - [Mixer Component Re-renders]
**Learning:** The `Mixer` component was re-rendering all `ChannelStrip` components every time a sequencer step was toggled because `trackMeterGetters` and `allTracksInfo` used the entire `tracks` array as a dependency. Since `toggleStep` returns a new `tracks` array reference (even for non-metadata changes), this broke memoization.
**Action:** Stabilize memoized values in `Mixer.tsx` by using `tracks.length` or a metadata-specific dependency (e.g., a joined string of names/colors) to ensure they only update when strictly necessary.
