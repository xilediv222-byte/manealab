module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Metodă neacceptată." });
  const key = process.env.MUREKA_API_KEY;
  if (!key) return res.status(503).json({ error: "Generatorul audio nu este configurat." });
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) return res.status(400).json({ error: "ID de generare invalid." });
  try {
    const upstream = await fetch("https://api.mureka.ai/v1/song/query/" + encodeURIComponent(id), {
      headers: { "Authorization": "Bearer " + key }
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status >= 500 ? 502 : upstream.status).json({ error: data?.error?.message || "Nu am putut verifica generarea." });
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: "Eroare la verificarea melodiei." });
  }
};