#!/usr/bin/env node
import fs from "node:fs";

const file = process.argv[2];

if (!file) {
  console.error("Usage: node estimate-duration.mjs <story-package.json>");
  process.exit(2);
}

const data = JSON.parse(fs.readFileSync(file, "utf8"));
const segments = Array.isArray(data.segments) ? data.segments : [];

const countHan = (text) => (String(text || "").match(/[\u3400-\u9fff]/g) || []).length;
const countNonWhitespace = (text) => String(text || "").replace(/\s/g, "").length;

const perSegment = segments.map((segment) => {
  const hanChars = countHan(segment.text);
  return {
    id: segment.id,
    part: segment.part,
    duration: segment.duration,
    hanChars,
    nonWhitespaceChars: countNonWhitespace(segment.text),
    estimatedMandarinMinutes: Number((hanChars / 240).toFixed(2))
  };
});

const hanChars = perSegment.reduce((sum, item) => sum + item.hanChars, 0);
const nonWhitespaceChars = perSegment.reduce((sum, item) => sum + item.nonWhitespaceChars, 0);

console.log(JSON.stringify({
  file,
  targetDurationMinutes: data.story?.totalDuration ?? data.profile?.durationMinutes ?? null,
  hanChars,
  nonWhitespaceChars,
  estimatedMandarinMinutes: Number((hanChars / 240).toFixed(2)),
  perSegment
}, null, 2));
