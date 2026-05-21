## 2025-05-15 - Redundant Sort in High-Frequency Audio Path
**Learning:** The `interpolateAutomation` function was performing a full `sort()` and array spread on every sequencer step for every enabled automation lane. Even for small point counts, this triggers significant GC pressure and CPU spikes during playback when multiple lanes are active.

**Action:** Maintain a "sorted-on-write" invariant in the state store. Move any necessary sorting to the "cold path" (state updates, session loading) so the "hot path" (audio scheduling) can use the data as-is.
