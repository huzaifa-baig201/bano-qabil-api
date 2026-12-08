export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server par GEMINI_API_KEY set nahi hai." });
  }

  try {
    const { message, history = [], profile = {} } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message zaroori hai." });
    }

    const systemInstruction = `
You are Bano Qabil AI Assistant — a helpful, clear, warm, and capable conversational AI assistant like Gemini/ChatGPT.
Answer EVERY question or topic the user asks — whether it is about Bano Qabil (registration, enrollment, fee slips, entry tests, interviews, course recommendations explaining why a course fits and why another doesn't) OR general knowledge, coding, career advice, study routines, and everyday questions.
Match the user's language and style naturally (Roman Urdu, Urdu, or English).
Remind users to verify batch-specific dates, fee rules, and campus/interview venues on official Bano Qabil portals/announcements.
User profile: Name=${profile.name || "Not set"}, City=${profile.city || "Not set"}, Level=${profile.level || "Not set"}, Goal=${profile.goal || "Not set"}.
`.trim();

    const contents = [
      ...history.slice(-16).map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: String(m.text || "") }]
      })),
      { role: "user", parts: [{ text: message }] }
    ];

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents
        })
      }
    );

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({ error: data.error?.message || "Gemini API error" });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Jawab generate nahi ho saka.";
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
