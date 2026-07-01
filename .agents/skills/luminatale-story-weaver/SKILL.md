---
name: luminatale-story-weaver
description: Create or repair LuminaTale bedtime story packages from daily fragments, diary entries, keywords, voice transcripts, image summaries, age stage, duration, and sleep goals. Use when Codex must weave coherent long-form sleep stories, story outlines, four-stage segments, TTS/light metadata, safety-aware age adaptation, or validate/repair LuminaTale story JSON. Do not use for UI, canvas starfield, player controls, login, storage, or server wiring.
---

# LuminaTale Story Weaver

This skill turns a user's daily fragments into a coherent LuminaTale bedtime story package. It exists only for story weaving and story-package validation.

## Trigger Scenarios

Use this skill when the task asks to:

- Turn daily life fragments, diary text, keywords, voice transcripts, or image summaries into a bedtime story.
- Create a LuminaTale story outline, clues, four-stage body, TTS plan, or light plan.
- Adapt a story by age band, duration, emotional state, or sleep goal.
- Repair an existing LuminaTale story package after validation fails.
- Check whether a LuminaTale story is coherent, safe, long enough, and aligned with user input.

## Non-Trigger Scenarios

Do not use this skill for:

- Webpage UI, CSS, design tokens, Canvas starfield rendering, or visual layout.
- Browser audio controls, player state, TTS service integration, or login/storage code.
- Marketing copy, app navigation, payment, analytics, or non-story product flows.
- Generic fiction unrelated to LuminaTale's sleep-story product rules.

## Required Workflow

Follow this workflow in order:

1. **Fragment sorting**: Normalize text, voice transcript, image summary, selected emotion, age band, duration, and sleep goal. Identify concrete nouns, places, objects, colors, actions, and emotional residue.
2. **Metaphor mapping**: Map the user's real-world fragments into a soft fictional motif. The connection must be perceptible, but the story must not mechanically repeat the diary.
3. **Story outline**: Lock protagonist, location, relationship, important object, throughline, title, theme, and scene motif before writing body text.
4. **Four-stage body**: Generate continuous segments using fixed ratios: entering 20%, development 40%, quieting 25%, sleep 15%.
5. **Logic validation**: Check continuity of protagonist, place, relationships, important object, stage transitions, age fit, safety boundaries, and user-fragment relevance.
6. **TTS and light output**: Add segment-level narration speed, volume, pause, light color, brightness, transition duration, and sleep-transition flags. Do not implement audio playback or Canvas.

## Duration Targets

Support 15, 20, 30, and 45 minute stories. Use these Han-character ranges for generated body text:

- 15 minutes: 3200-4200 Han characters.
- 20 minutes: 4200-5600 Han characters.
- 30 minutes: 6200-8400 Han characters.
- 45 minutes: 9000-12600 Han characters.

The last 15% must not introduce new people, places, tasks, threats, or tense plot turns.

## Repair Rule

If validation fails, repair only the failing segment or metadata field. Keep passing outline fields, segments, TTS settings, light settings, and safe content unchanged unless they directly cause the failure.

## References

Read only the references needed for the task:

- `references/audience-guidelines.md` for age-band adaptation.
- `references/story-architecture.md` for structure, continuity, and duration.
- `references/xiaomeng-voice.md` for voice and forbidden expressions.
- `references/safety-boundaries.md` for risk handling.
- `references/output-schema.md` for the required JSON Schema.

## Scripts

Use these scripts before returning story packages:

```bash
node .agents/skills/luminatale-story-weaver/scripts/validate-story.mjs <story-package.json>
node .agents/skills/luminatale-story-weaver/scripts/estimate-duration.mjs <story-package.json>
```

Validation must pass before the package is considered complete.
