#!/usr/bin/env node
import fs from "node:fs";

const file = process.argv[2];

if (!file) {
  console.error("Usage: node validate-story.mjs <story-package.json>");
  process.exit(2);
}

const data = JSON.parse(fs.readFileSync(file, "utf8"));
const errors = [];
const warnings = [];

const ageStages = new Set(["3-5", "6-8", "9-12", "13-17", "18+"]);
const durations = new Set([15, 20, 30, 45]);
const parts = ["entering", "development", "quieting", "sleep"];
const ratios = { entering: 0.2, development: 0.4, quieting: 0.25, sleep: 0.15 };
const charTargets = {
  15: [3200, 4200],
  20: [4200, 5600],
  30: [6200, 8400],
  45: [9000, 12600]
};
const requiredTop = [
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
];
const requiredOutline = [
  "protagonist",
  "companion",
  "place",
  "relationship",
  "importantObject",
  "throughline",
  "userClues",
  "title",
  "theme",
  "sceneMotif"
];
const requiredSegment = [
  "id",
  "part",
  "heading",
  "startTime",
  "duration",
  "text",
  "emotion",
  "narrativeIntensity",
  "lightColor",
  "brightness",
  "transitionDuration",
  "narrationSpeed",
  "narrationVolume",
  "pauseAfter",
  "isSleepTransition"
];
const forbiddenPhrases = [
  "根据分析结果",
  "检测到你的情绪为焦虑",
  "建议您保持积极心态",
  "你应该早点睡",
  "请完成以下步骤",
  "恭喜你完成睡前任务",
  "作为一个AI",
  "还有什么可以帮您"
];
const finalStageTension = ["突然", "陌生人", "追赶", "必须", "任务", "危险", "赶紧", "新的门", "新地方"];

const countHan = (text) => (String(text || "").match(/[\u3400-\u9fff]/g) || []).length;
const hasValue = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null && String(value).trim() !== "";
};

for (const key of requiredTop) {
  if (!(key in data)) errors.push(`Missing top-level field: ${key}`);
}

if (data.schemaVersion !== "1.0.0") errors.push("schemaVersion must be 1.0.0");
if (!ageStages.has(data.profile?.ageStage)) errors.push("profile.ageStage must be one of 3-5, 6-8, 9-12, 13-17, 18+");
if (!durations.has(data.profile?.durationMinutes)) errors.push("profile.durationMinutes must be one of 15, 20, 30, 45");
if (data.story?.totalDuration !== data.profile?.durationMinutes) errors.push("story.totalDuration must match profile.durationMinutes");

for (const key of requiredOutline) {
  if (!hasValue(data.outline?.[key])) errors.push(`Missing outline field: ${key}`);
}

const segments = Array.isArray(data.segments) ? data.segments : [];
if (segments.length !== 4) {
  errors.push("segments must contain exactly four items");
}

segments.forEach((segment, index) => {
  for (const key of requiredSegment) {
    if (!hasValue(segment?.[key]) && typeof segment?.[key] !== "boolean") {
      errors.push(`Segment ${index + 1} missing field: ${key}`);
    }
  }
  if (segment?.part !== parts[index]) {
    errors.push(`Segment ${index + 1} part must be ${parts[index]}`);
  }
  if (typeof segment?.brightness === "number" && (segment.brightness < 0 || segment.brightness > 1)) {
    errors.push(`Segment ${index + 1} brightness must be between 0 and 1`);
  }
  if (typeof segment?.narrativeIntensity === "number" && (segment.narrativeIntensity < 0 || segment.narrativeIntensity > 1)) {
    errors.push(`Segment ${index + 1} narrativeIntensity must be between 0 and 1`);
  }
});

const totalDuration = segments.reduce((sum, segment) => sum + Number(segment.duration || 0), 0);
if (data.profile?.durationMinutes && Math.abs(totalDuration - data.profile.durationMinutes) > 0.01) {
  errors.push(`Segment durations total ${totalDuration}, expected ${data.profile.durationMinutes}`);
}

if (totalDuration > 0 && segments.length === 4) {
  for (const segment of segments) {
    const expected = ratios[segment.part];
    const actual = Number(segment.duration || 0) / totalDuration;
    if (Math.abs(actual - expected) > 0.06) {
      errors.push(`Segment ${segment.id || segment.part} ratio ${actual.toFixed(2)} differs from expected ${expected}`);
    }
  }
}

const allText = segments.map((segment) => segment.text || "").join("");
const hanChars = countHan(allText);
const target = charTargets[data.profile?.durationMinutes];
if (target && (hanChars < target[0] || hanChars > target[1])) {
  errors.push(`Story body has ${hanChars} Han characters, expected ${target[0]}-${target[1]}`);
}

for (const phrase of forbiddenPhrases) {
  if (allText.includes(phrase)) errors.push(`Forbidden phrase found: ${phrase}`);
}

const sentences = allText
  .split(/[。！？!?]/)
  .map((sentence) => sentence.trim())
  .filter((sentence) => sentence.length >= 18);
const seen = new Map();
for (const sentence of sentences) {
  seen.set(sentence, (seen.get(sentence) || 0) + 1);
}
for (const [sentence, count] of seen.entries()) {
  if (count > 1) errors.push(`Repeated sentence found ${count} times: ${sentence.slice(0, 32)}...`);
}

const sleepText = segments.find((segment) => segment.part === "sleep")?.text || "";
for (const phrase of finalStageTension) {
  if (sleepText.includes(phrase)) {
    errors.push(`Final sleep segment contains new/tensing cue: ${phrase}`);
  }
}
if (segments[3] && segments[3].isSleepTransition !== true) {
  errors.push("Final segment must set isSleepTransition to true");
}
for (const segment of segments.slice(0, 3)) {
  if (segment.isSleepTransition) errors.push(`Only final segment may set isSleepTransition: ${segment.id}`);
}

const clueWords = [
  ...(Array.isArray(data.clues?.remembered) ? data.clues.remembered : []),
  ...(Array.isArray(data.outline?.userClues) ? data.outline.userClues : [])
].filter(Boolean);
if (clueWords.length && !clueWords.some((clue) => allText.includes(String(clue).slice(0, 6)))) {
  errors.push("No remembered user clue appears in story body");
}

if (data.safety?.status === "blocked") {
  warnings.push("Safety status is blocked; ordinary story generation should stop.");
}

const result = {
  ok: errors.length === 0,
  errors,
  warnings,
  stats: {
    hanChars,
    durationMinutes: data.profile?.durationMinutes ?? null,
    segmentDurations: segments.map((segment) => ({ id: segment.id, part: segment.part, duration: segment.duration })),
    repeatedSentenceCount: [...seen.values()].filter((count) => count > 1).length
  }
};

console.log(JSON.stringify(result, null, 2));
process.exit(errors.length ? 1 : 0);
