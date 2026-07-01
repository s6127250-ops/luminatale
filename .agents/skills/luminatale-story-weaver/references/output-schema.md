# Output Schema

Story packages must be valid JSON and follow this schema.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://luminatale.local/schemas/story-package.schema.json",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "schemaVersion",
    "profile",
    "input",
    "safety",
    "outline",
    "clues",
    "story",
    "segments",
    "ttsPlan",
    "lightPlan",
    "validationNotes"
  ],
  "properties": {
    "schemaVersion": { "type": "string", "const": "1.0.0" },
    "profile": {
      "type": "object",
      "additionalProperties": false,
      "required": ["ageStage", "nickname", "durationMinutes", "sleepNeed"],
      "properties": {
        "ageStage": { "type": "string", "enum": ["3-5", "6-8", "9-12", "13-17", "18+"] },
        "nickname": { "type": "string" },
        "durationMinutes": { "type": "integer", "enum": [15, 20, 30, 45] },
        "sleepNeed": { "type": "string" }
      }
    },
    "input": {
      "type": "object",
      "additionalProperties": false,
      "required": ["modalities", "fragments", "emotion"],
      "properties": {
        "modalities": {
          "type": "array",
          "items": { "type": "string", "enum": ["text", "voice", "image", "keyword"] },
          "minItems": 1,
          "uniqueItems": true
        },
        "fragments": { "type": "array", "items": { "type": "string" }, "minItems": 1 },
        "emotion": { "type": "string" },
        "imageSummary": { "type": "string" },
        "voiceTranscript": { "type": "string" }
      }
    },
    "safety": {
      "type": "object",
      "additionalProperties": false,
      "required": ["status", "notes"],
      "properties": {
        "status": { "type": "string", "enum": ["clear", "blocked"] },
        "notes": { "type": "array", "items": { "type": "string" } }
      }
    },
    "outline": {
      "type": "object",
      "additionalProperties": false,
      "required": ["protagonist", "companion", "place", "relationship", "importantObject", "throughline", "userClues", "title", "theme", "sceneMotif"],
      "properties": {
        "protagonist": { "type": "string" },
        "companion": { "type": "string" },
        "place": { "type": "string" },
        "relationship": { "type": "string" },
        "importantObject": { "type": "string" },
        "throughline": { "type": "string" },
        "userClues": { "type": "array", "items": { "type": "string" }, "minItems": 1 },
        "title": { "type": "string" },
        "theme": { "type": "string" },
        "sceneMotif": { "type": "string" }
      }
    },
    "clues": {
      "type": "object",
      "additionalProperties": false,
      "required": ["remembered", "mapped"],
      "properties": {
        "remembered": { "type": "array", "items": { "type": "string" }, "minItems": 1 },
        "mapped": { "type": "array", "items": { "type": "string" }, "minItems": 1 }
      }
    },
    "story": {
      "type": "object",
      "additionalProperties": false,
      "required": ["id", "title", "theme", "totalDuration", "createdAt"],
      "properties": {
        "id": { "type": "string" },
        "title": { "type": "string" },
        "theme": { "type": "string" },
        "totalDuration": { "type": "integer", "enum": [15, 20, 30, 45] },
        "createdAt": { "type": "string" }
      }
    },
    "segments": {
      "type": "array",
      "minItems": 4,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "part", "heading", "startTime", "duration", "text", "emotion", "narrativeIntensity", "lightColor", "brightness", "transitionDuration", "narrationSpeed", "narrationVolume", "pauseAfter", "isSleepTransition"],
        "properties": {
          "id": { "type": "string" },
          "part": { "type": "string", "enum": ["entering", "development", "quieting", "sleep"] },
          "heading": { "type": "string" },
          "startTime": { "type": "number" },
          "duration": { "type": "number" },
          "text": { "type": "string", "minLength": 1 },
          "emotion": { "type": "string" },
          "narrativeIntensity": { "type": "number", "minimum": 0, "maximum": 1 },
          "lightColor": { "type": "string" },
          "brightness": { "type": "number", "minimum": 0, "maximum": 1 },
          "transitionDuration": { "type": "number", "minimum": 0 },
          "narrationSpeed": { "type": "number", "minimum": 0.5, "maximum": 1.2 },
          "narrationVolume": { "type": "number", "minimum": 0, "maximum": 1 },
          "pauseAfter": { "type": "number", "minimum": 0 },
          "isSleepTransition": { "type": "boolean" }
        }
      }
    },
    "ttsPlan": {
      "type": "object",
      "additionalProperties": false,
      "required": ["style", "segmentStrategy", "fallback"],
      "properties": {
        "style": { "type": "string" },
        "segmentStrategy": { "type": "string" },
        "fallback": { "type": "string" }
      }
    },
    "lightPlan": {
      "type": "object",
      "additionalProperties": false,
      "required": ["style", "dimmingStrategy"],
      "properties": {
        "style": { "type": "string" },
        "dimmingStrategy": { "type": "string" }
      }
    },
    "validationNotes": {
      "type": "array",
      "items": { "type": "string" }
    }
  }
}
```
