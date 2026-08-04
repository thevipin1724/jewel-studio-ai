// netlify/functions/_shared.js
const GEMINI_IMAGE_MODEL = "gemini-3-pro-image-preview"; // Nano Banana Pro
const GEMINI_TEXT_MODEL = "gemini-2.5-flash";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "jewellery-images";

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
    body: JSON.stringify(body),
  };
}

async function callGeminiImage(promptText, base64Image, mimeType) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: promptText },
            { inline_data: { mime_type: mimeType, data: base64Image } },
          ],
        },
      ],
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Gemini image error: ${JSON.stringify(data)}`);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p.inlineData || p.inline_data);
  const inline = imgPart?.inlineData || imgPart?.inline_data;
  if (!inline?.data) {
    throw new Error("No image returned from Gemini: " + JSON.stringify(data));
  }
  return {
    base64: inline.data,
    mimeType: inline.mimeType || inline.mime_type || "image/png",
  };
}

async function callGeminiCaption(base64Image, mimeType) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TEXT_MODEL}:generateContent`;
  const prompt = `Is jewellery image ke liye ek catchy Instagram title (5-6 words) aur ek engaging caption (2-3 lines, with 5-6 relevant hashtags) generate karo social media post ke liye. Return ONLY valid JSON in this exact shape, no markdown, no backticks: {"title": "...", "caption": "..."}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64Image } },
          ],
        },
      ],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Gemini caption error: ${JSON.stringify(data)}`);
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  try {
    return JSON.parse(text);
  } catch {
    return { title: "New Arrival", caption: text };
  }
}

async function uploadToSupabase(path, base64Data, mimeType) {
  const buffer = Buffer.from(base64Data, "base64");
  const url = `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${path}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      apikey: SUPABASE_SERVICE_KEY,
      "Content-Type": mimeType,
      "x-upsert": "true",
    },
    body: buffer,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase upload failed: ${errText}`);
  }
  return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${path}`;
}

module.exports = {
  jsonResponse,
  callGeminiImage,
  callGeminiCaption,
  uploadToSupabase,
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY,
};
