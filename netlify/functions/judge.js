// Serverless function: asks an AI (Groq, free tier) whether a story sounds believable.
// The API key lives in Netlify's environment variables, never in the page.
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }
  let story = "";
  try { story = String(JSON.parse(event.body || "{}").story || "").slice(0, 400); } catch (e) {}
  if (!story) return { statusCode: 400, body: "Missing story" };

  const key = process.env.GROQ_API_KEY;
  if (!key) return { statusCode: 500, body: "GROQ_API_KEY is not set" };

  const prompt = `You are a panelist on a comedy panel show like "Would I Lie to You?". A guest told this story:\n"""${story}"""\nDecide whether you believe it. Be fair and playful: convincing specifics can fool you, and wild or convenient claims make you suspicious. Reply with JSON only, no other text: {"verdict":"believe"} or {"verdict":"doubt"}`;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 20,
        temperature: 0.8
      })
    });
    const data = await res.json();
    const text = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
    const verdict = /"verdict"\s*:\s*"believe"/i.test(text) ? "believe" : "doubt";
    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ verdict })
    };
  } catch (err) {
    return { statusCode: 502, body: "Judge unavailable" };
  }
};
