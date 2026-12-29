import "dotenv/config";
import express from "express";
import path from "node:path";
import { region } from "./region-data.js";

const app = express();
app.get("/", (_req, res) => res.sendFile(path.resolve("index.html")));
app.use("/src", express.static(path.resolve("src")));
app.get("/api/health", (_req, res) => res.json({ ok: true, analysis: "browser" }));
app.get("/api/region", (_req, res) => res.json(region));

const port = Number(process.env.PORT || 3001);
app.listen(port, "0.0.0.0", () => console.log(`광산구 분리배출 도우미 실행 중: http://localhost:${port}`));