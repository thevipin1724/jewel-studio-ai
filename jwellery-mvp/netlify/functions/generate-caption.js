const { jsonResponse, callGeminiCaption } = require("./_shared");

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return jsonResponse(200, {});
  if (event.httpMethod !== "POST") return jsonResponse(405, { error: "Method not allowed" });

  try {
    const { imageBase64, mimeType } = JSON.parse(event.body);
    if (!imageBase64) return jsonResponse(400, { error: "imageBase64 is required" });

    const data = await callGeminiCaption(imageBase64, mimeType || "image/jpeg");
    return jsonResponse(200, data);
  } catch (err) {
    console.error(err);
    return jsonResponse(500, { error: err.message });
  }
};
