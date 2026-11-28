module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Metodă neacceptată." });
  const key = process.env.MUREKA_API_KEY;
  if (!key) return res.status(503).json({ error: "Generatorul audio nu este configurat încă. Administratorul site-ului trebuie să adauge cheia Mureka în Vercel → Settings → Environment Variables, cu numele MUREKA_API_KEY." });

  try {
    const { lyrics, style, mood, energy, gender } = req.body || {};
    if (typeof lyrics !== "string" || lyrics.trim().length < 20) {
      return res.status(400).json({ error: "Adaugă versuri (minimum 20 de caractere)." });
    }
    if (lyrics.length > 5000) return res.status(400).json({ error: "Versurile pot avea maximum 5.000 de caractere." });

    const safeStyle = typeof style === "string" ? style.slice(0, 100) : "manele moderne";
    const safeMood = typeof mood === "string" ? mood.slice(0, 80) : "melodic";
    const safeEnergy = typeof energy === "string" ? energy.slice(0, 40) : "medie";
    const voice = gender === "female" ? "female" : "male";

    const upstream = await fetch("https://api.mureka.ai/v1/song/generate", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        lyrics: lyrics.trim(),
        model: "auto",
        n: 1,
        prompt: "Romanian-language original manele, " + safeStyle + ", " + safeMood + ", " + safeEnergy + " energy, " + voice + " singing voice, expressive melodic vocals, rich Romanian party arrangement with accordion, synth, bass and percussion. Sing the supplied Romanian lyrics clearly. Create a complete song with vocals and instrumental accompaniment."
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status >= 500 ? 502 : upstream.status).json({
        error: data?.error?.message || data?.message || "Serviciul de muzică nu a acceptat cererea."
      });
    }
    if (!data.id) return res.status(502).json({ error: "Serviciul nu a returnat un ID pentru generare." });
    return res.status(200).json({ taskId: String(data.id), status: data.status || "queued" });
  } catch (error) {
    return res.status(500).json({ error: "Nu am putut porni generarea. Încearcă din nou." });
  }
};