import "dotenv/config";
import express from "express";
import multer from "multer";
import path from "node:path";
import OpenAI from "openai";
import { region } from "./region-data.js";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) return callback(new Error("이미지 파일만 올릴 수 있어요."));
    callback(null, true);
  }
});
app.get("/", (_req, res) => res.sendFile(path.resolve("index.html")));
app.use("/src", express.static(path.resolve("src")));
app.get("/api/health", (_req, res) => res.json({ ok: true, apiKeyConfigured: Boolean(process.env.OPENAI_API_KEY) }));
app.get("/api/region", (_req, res) => res.json(region));

app.post("/api/analyze", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "사진을 먼저 선택해 주세요." });
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: "서버에 AI API 키가 설정되지 않았어요." });
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const image = req.file.buffer.toString("base64");
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `당신은 대한민국 생활폐기물 분리배출 안내 도우미입니다. 시범 지역은 ${region.sido} ${region.sigungu}, 주거 형태는 ${region.housing}입니다.
사진 속 품목을 식별하고 한국의 일반적인 분리배출 원칙에 따라 한국어로 안내하세요.
지역별 최신 세부 규정을 확인하지 못한 경우 광산구의 확정 규정인 것처럼 말하지 말고 확인이 필요하다고 밝혀 주세요.
수거 요일이나 배출 시간을 추측하지 마세요. 애매하면 단정하지 말고 품목/재질 확인 필요라고 답하세요.
반드시 JSON 객체로 item, category, how_to, caution 네 문자열 필드를 반환하세요.` },
        { role: "user", content: [
          { type: "text", text: "사진 속 물건의 분리배출 방법을 알려 주세요." },
          { type: "image_url", image_url: { url: `data:${req.file.mimetype};base64,${image}`, detail: "high" } }
        ]}
      ]
    });
    res.json(JSON.parse(completion.choices[0]?.message?.content || "{}"));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "사진을 분석하지 못했어요. 잠시 후 다시 시도해 주세요." });
  }
});
app.use((error, _req, res, _next) => res.status(400).json({ error: error.message || "요청을 처리하지 못했어요." }));
const port = Number(process.env.PORT || 3001);
app.listen(port, "0.0.0.0", () => console.log(`광산구 분리배출 도우미 실행 중: http://localhost:${port}`));