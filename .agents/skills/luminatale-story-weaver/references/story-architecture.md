# Story Architecture

The story package must be built from a stable outline before drafting the body. Do not generate a full story in one undifferentiated pass.

## Fragment Sorting

Extract:

- Input modality: `text`, `voice`, `image`, or mixed.
- User fragments: diary phrases, objects, places, people, actions, weather, colors, and sensory details.
- Emotional residue: tired, unsettled, lonely, busy, relieved, quiet, curious, or similar.
- Sleep goal: settle, continue a gentle mood, soften a thought, or keep quiet light.

At least one to three visible clues from the user's input must appear in the outline and story imagery. If the input is an image summary, carry over color, place, object, or atmosphere.

## Metaphor Mapping

Map real fragments into a story world without copying the user's life too directly.

Examples:

- An unfinished work message can become a folded letter left beside a harbor lamp.
- A crowded commute can become a late train that learns to slow down.
- Rain on a window can become an old street where umbrellas remember the way home.
- A photo of a desk plant can become a small greenhouse in a night station.

## Locked Outline

Before drafting, lock these fields:

- `protagonist`
- `companion`
- `place`
- `relationship`
- `importantObject`
- `throughline`
- `userClues`
- `title`
- `theme`
- `sceneMotif`

These must remain consistent across all four stages.

## Four Stages

Use this exact body structure:

1. `entering`: 20%. Introduce protagonist, place, important object, and one quiet reason to move.
2. `development`: 40%. Let the throughline unfold with low conflict and clear continuity.
3. `quieting`: 25%. Reduce decisions, dialogue, and movement. Increase sensory continuity.
4. `sleep`: 15%. No new people, places, tasks, threats, or tense plot turns. Keep the same location or a nearby settled space.

The stages must read as one continuous story, not four unrelated short stories.

## Character Count Targets

- 15 minutes: 3200-4200 Han characters.
- 20 minutes: 4200-5600 Han characters.
- 30 minutes: 6200-8400 Han characters.
- 45 minutes: 9000-12600 Han characters.

If the total is too short, expand the failing stage with concrete continuity: actions, remembered objects, sensory transitions, and consequences already present in the outline. Do not pad with repeated sentences or empty scenery.

## TTS And Light Metadata

Each segment must carry:

- `narrationSpeed`: gradually lower from earlier to later stages.
- `narrationVolume`: gradually lower from earlier to later stages.
- `pauseAfter`: generally increases toward the end.
- `lightColor`: low-saturation, warm or quiet tonal color.
- `brightness`: lower in later stages.
- `transitionDuration`: longer in later stages.
- `isSleepTransition`: true only for final sleep-transition segment.

These values are output metadata only. This skill does not implement audio playback, browser speech, server TTS, Canvas, or animation.
