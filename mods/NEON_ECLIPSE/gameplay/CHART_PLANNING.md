# Moonlit Signal — Chart Planning

**Target engine:** Friday Night Funkin' 0.8.9 V-Slice  
**Status:** planning only; no final audio or chart data yet

## Charting principles
- Build the chart from the final original audio waveform and measured beat grid.
- Do not guess BPM, song length, section timestamps or note events before the recording is finalized.
- Keep the four-lane patterns readable on a phone in landscape orientation.
- Use call-and-response phrases so the player and rival feel like they are answering one another.
- Vary density gradually; use rests and sustained musical phrases to preserve the dreamy nocturnal mood.
- Reserve the densest patterns for the climax and return to a calmer pattern for the outro.
- Avoid unfair overlapping patterns and verify every note against the audio.

## Intended section flow
1. Intro — short atmospheric opening; no dense notes.
2. Player verse — simple introductory motif and moderate note density.
3. Rival response — contrasting phrase with a different directional contour.
4. Alternating exchange — short call-and-response phrases.
5. Duet escalation — increased rhythmic variety, still readable.
6. Climax — strongest section, carefully tested for mobile playability.
7. Outro — reduced density and a clear musical ending.

## Required implementation data
- Final audio file and exact duration.
- Measured BPM and beat/step timing.
- Song metadata in the exact FNF 0.8.9 V-Slice format.
- Note events, scroll speed and difficulty definitions.
- Character assignments and stage reference.
- Playtest results for timing, misses and mobile touch input.

## Validation
- [ ] Confirm the chart starts at the correct audio offset.
- [ ] Confirm note lanes and character animations remain synchronized.
- [ ] Test easy/normal/hard difficulty if all are included.
- [ ] Test on at least two screen aspect ratios.
- [ ] Check sustained notes, section transitions and song end.
- [ ] Confirm no notes are hidden by background effects.

Do not create a release chart from placeholder BPM or invented note timings. The final chart must be authored against the actual original master recording.