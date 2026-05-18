import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const GOOGLE_TRANSLATE_API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY;

/** Map UI / BCP-47-ish codes to Google Cloud Translation language codes */
const TO_GOOGLE = {
  "zh-Hans": "zh-CN",
  "zh-Hant": "zh-TW",
};

/** Map Google response codes back to UI codes for labels */
const FROM_GOOGLE = {
  "zh-CN": "zh-Hans",
  "zh-TW": "zh-Hant",
};

function toGoogleCode(code) {
  if (!code || code === "auto") return undefined;
  return TO_GOOGLE[code] ?? code;
}

function fromGoogleCode(code) {
  if (!code) return undefined;
  return FROM_GOOGLE[code] ?? code;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    configured: Boolean(GOOGLE_TRANSLATE_API_KEY),
  });
});

app.post("/api/translate", async (req, res) => {
  const { text, from, to } = req.body;

  if (!text?.trim()) {
    return res.status(400).json({ error: "Text is required." });
  }
  if (!to) {
    return res.status(400).json({ error: "Target language is required." });
  }
  if (!GOOGLE_TRANSLATE_API_KEY) {
    return res.status(503).json({
      error:
        "Translation service is not configured. Add GOOGLE_TRANSLATE_API_KEY to your .env file.",
    });
  }

  const target = toGoogleCode(to);
  const source = from && from !== "auto" ? toGoogleCode(from) : undefined;

  const url = new URL("https://translation.googleapis.com/language/translate/v2");
  url.searchParams.set("key", GOOGLE_TRANSLATE_API_KEY);

  const body = {
    q: text.trim(),
    target,
    format: "text",
  };
  if (source) {
    body.source = source;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      const message =
        data?.error?.message ||
        data?.error?.errors?.[0]?.message ||
        "Translation request failed.";
      return res.status(response.status >= 400 ? response.status : 502).json({
        error: message,
      });
    }

    const t = data?.data?.translations?.[0];
    const translated = t?.translatedText;
    const detectedRaw = t?.detectedSourceLanguage;

    if (!translated) {
      return res.status(502).json({ error: "No translation returned from API." });
    }

    const detectedLanguage =
      fromGoogleCode(detectedRaw) || detectedRaw || (from !== "auto" ? from : undefined);

    res.json({
      translatedText: translated,
      detectedLanguage,
    });
  } catch (err) {
    console.error("Translation error:", err);
    res.status(500).json({ error: "Failed to reach translation service." });
  }
});

const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (!GOOGLE_TRANSLATE_API_KEY) {
    console.warn(
      "Warning: GOOGLE_TRANSLATE_API_KEY missing. Copy .env.example to .env and add your Google Cloud API key."
    );
  }
});
