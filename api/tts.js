function readJson(request) {
  return new Promise((resolveRead, rejectRead) => {
    if (request.body && typeof request.body === "object") {
      resolveRead(request.body);
      return;
    }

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

export default async function handler(request, response) {
  if (request.method === "OPTIONS") {
    response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.status(204).end();
    return;
  }

  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    response.status(503).json({ error: "TTS key is not configured on the server." });
    return;
  }

  try {
    const body = await readJson(request);
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const segmentIndex = Number.isFinite(body.segmentIndex) ? Number(body.segmentIndex) : 0;
    const totalSegments = Number.isFinite(body.totalSegments) ? Number(body.totalSegments) : 1;

    if (!text) {
      response.status(400).json({ error: "Text is required." });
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

    if (!ttsResponse.ok) {
      const detail = await ttsResponse.text().catch(() => "");
      response.status(502).json({ error: "TTS generation failed.", detail: detail.slice(0, 400) });
      return;
    }

    const audio = Buffer.from(await ttsResponse.arrayBuffer());
    response.setHeader("Content-Type", "audio/mpeg");
    response.setHeader("Cache-Control", "no-store");
    response.status(200).send(audio);
  } catch (error) {
    response.status(500).json({ error: error instanceof Error ? error.message : "Server error." });
  }
}
