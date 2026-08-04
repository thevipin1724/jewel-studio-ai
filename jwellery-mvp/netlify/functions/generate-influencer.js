const { jsonResponse, callGeminiImage, uploadToSupabase, SUPABASE_URL, SUPABASE_SERVICE_KEY } = require("./_shared");

const PROMPT = `Show this exact jewellery piece being worn by a photogenic Indian female model, close-up shot focused on the jewellery (neck/ear/wrist depending on piece type), soft natural lighting, warm skin tone, elegant blurred background, fashion editorial style. Preserve the exact design, stone placement, and metal color of the jewellery - do not alter its shape or details.`;

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return jsonResponse(200, {});
  if (event.httpMethod !== "POST") return jsonResponse(405, { error: "Method not allowed" });

  try {
    const { imageBase64, mimeType } = JSON.parse(event.body);
    if (!imageBase64) return jsonResponse(400, { error: "imageBase64 is required" });

    const result = await callGeminiImage(PROMPT, imageBase64, mimeType || "image/jpeg");

    let url = null;
    if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
      try {
        url = await uploadToSupabase(`${Date.now()}-influencer.png`, result.base64, result.mimeType);
      } catch (e) {
        console.error("Supabase upload failed:", e.message);
      }
    }

    return jsonResponse(200, {
      image: `data:${result.mimeType};base64,${result.base64}`,
      url,
    });
  } catch (err) {
    console.error(err);
    return jsonResponse(500, { error: err.message });
  }
};
