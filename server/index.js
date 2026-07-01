import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const port = Number(process.env.PORT || 8787);

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) continue;
    const key = trimmed.slice(0, equalsIndex).trim();
    const value = trimmed.slice(equalsIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

function readJson(request) {
  return new Promise((resolveRead, rejectRead) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 250_000) {
        request.destroy();
        rejectRead(new Error("Request body too large"));
      }
    });
    request.on("end", () => {
      try {
        resolveRead(body ? JSON.parse(body) : {});
      } catch {
        rejectRead(new Error("Invalid JSON"));
      }
    });
    request.on("error", rejectRead);
  });
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

function ttsInstructions(segmentIndex, totalSegments) {
  const progress = totalSegments <= 1 ? 0 : segmentIndex / (totalSegments - 1);
  const lateStory = progress >= 0.5;
  return [
    "Narrate in natural Mandarin Chinese with a warm, close, bedtime-story tone.",
    "Sound calm, intimate, and unhurried, not like customer support, news reading, or a children's TV host.",
    "Use soft phrasing, gentle pauses, and low dramatic intensity.",
    lateStory
      ? "This is the later half of the story: gradually slow down, reduce pitch movement, and make the cadence quieter and more even."
      : "Keep the pace slow but still gently engaged, with restrained expression.",
  ].join(" ");
}

async function handleTts(request, response) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    sendJson(response, 503, { error: "TTS key is not configured on the server." });
    return;
  }

  const body = await readJson(request);
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const segmentIndex = Number.isFinite(body.segmentIndex) ? Number(body.segmentIndex) : 0;
  const totalSegments = Number.isFinite(body.totalSegments) ? Number(body.totalSegments) : 1;

  if (!text) {
    sendJson(response, 400, { error: "Text is required." });
    return;
  }

  const ttsResponse = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.TTS_MODEL || "gpt-4o-mini-tts",
      voice: process.env.TTS_VOICE || "verse",
      input: text,
      instructions: ttsInstructions(segmentIndex, totalSegments),
      response_format: "mp3",
    }),
  });

  if (!ttsResponse.ok || !ttsResponse.body) {
    const detail = await ttsResponse.text().catch(() => "");
    sendJson(response, 502, { error: "TTS generation failed.", detail: detail.slice(0, 400) });
    return;
  }

  response.writeHead(200, {
    "Content-Type": "audio/mpeg",
    "Cache-Control": "no-store",
  });

  const reader = ttsResponse.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    response.write(Buffer.from(value));
  }
  response.end();
}

loadEnv();

createServer(async (request, response) => {
  try {
    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      response.end();
      return;
    }

    if (request.method === "GET" && request.url === "/api/health") {
      sendJson(response, 200, { ok: true, ttsConfigured: Boolean(process.env.OPENAI_API_KEY) });
      return;
    }

    if (request.method === "POST" && request.url === "/api/tts") {
      await handleTts(request, response);
      return;
    }

    sendJson(response, 404, { error: "Not found." });
  } catch (error) {
    sendJson(response, 500, { error: error instanceof Error ? error.message : "Server error." });
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`LuminaTale TTS server listening at http://127.0.0.1:${port}`);
});
