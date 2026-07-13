import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.post("/summarize", async (req, res) => {
    console.log("POST /summarize geldi");
console.log(req.body);
  try {
    const { transcript, mode } = req.body;

    const prompt =
  mode === "short"
    ? `
Sen dünyanın en iyi eğitim içerik editörlerinden birisin.

Aşağıdaki ders transcriptini analiz et.

Cevabını TAM OLARAK aşağıdaki formatta ver.

# 🎯 Dersin Amacı

Bu dersin temel amacını 2-3 cümleyle açıkla.

# 📝 Kısa Özet

En önemli bilgileri 6-8 madde halinde yaz.

# 🔑 Ana Noktalar

Öğrencinin mutlaka bilmesi gereken kritik noktaları madde madde yaz.

# 📌 Sonuç

Bu dersten akılda kalması gereken en önemli mesajı 2-3 cümlede özetle.

Kurallar:

- Türkçe yaz.
- Markdown kullan.
- Gereksiz tekrar yapma.
- Teknik terimleri koru.
- Madde işaretleri kullan.
- Uzun paragraflar yazma.
- Transcriptte olmayan bilgi ekleme.
`
    : `
Sen deneyimli bir üniversite ders notu editörüsün.

Aşağıdaki transcripti profesyonel ders notuna dönüştür.

Cevabı aşağıdaki formatta ver.

# 📖 Ders Özeti

Konuya kısa giriş yap.

# 📚 Konular

Her ana konuyu ayrı başlık altında açıkla.

Her başlıkta:

- Tanım
- Açıklama
- Önemli noktalar
- Gerekirse örnek

# 📌 Önemli Kavramlar

| Kavram | Açıklama |

şeklinde tablo oluştur.

# ✅ Sonuç

Öğrencinin tekrar ederken bakacağı kısa bir özet yaz.

Kurallar:

- Türkçe yaz.
- Markdown kullan.
- Çok uzun paragraflar yazma.
- Aynı bilgiyi tekrar etme.
- Transcript dışında bilgi ekleme.
`;

    const response = await openai.responses.create({
      model: "gpt-5.5",
      input: `${prompt}\n\nTranscript:\n${transcript}`,
    });

    res.json({
      summary: response.output_text,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Summary generation failed",
    });
  }
});
app.post("/chat", async (req, res) => {
  try {
    const { transcript, question } = req.body;

    const response = await openai.responses.create({
      model: "gpt-5.5",
      input: `
Sen bu dersin öğretmenisin.

Aşağıdaki transcripti referans alarak soruyu cevapla.

Transcript:
${transcript}

Soru:
${question}

Kurallar:

- Türkçe cevap ver.
- Transcript dışına çıkma.
- Anlaşılır ol.
- Gerekirse örnek ver.
`,
    });

    res.json({
      answer: response.output_text,
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Chat failed",
    });
  }
});

const PORT = 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

server.on("error", (err) => {
  console.error("Listen error:", err);
});

process.on("exit", (code) => {
  console.log("Process exiting with code:", code);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
});