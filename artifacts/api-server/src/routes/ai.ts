import { Router, type IRouter } from "express";
import multer from "multer";
import OpenAI from "openai";
import { db, activityLogTable, marketPricesTable } from "@workspace/db";
import {
  DiagnoseCropBody,
  DiagnoseCropResponse,
  GetMarketAdviceBody,
  GetMarketAdviceResponse,
} from "@workspace/api-zod";
import { pngMarketPriceBaseline } from "./market";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

const router: IRouter = Router();

function buildDiagnoseResult(raw: Record<string, unknown>, cropType: string) {
  return DiagnoseCropResponse.parse({
    disease: String(raw.disease ?? "Unknown"),
    confidence: String(raw.confidence ?? "Low"),
    symptoms_matched: Array.isArray(raw.symptoms_matched) ? raw.symptoms_matched : [],
    treatment: String(raw.treatment ?? ""),
    prevention: String(raw.prevention ?? ""),
    urgency: (["low", "medium", "high", "critical"].includes(String(raw.urgency)) ? raw.urgency : "medium") as "low" | "medium" | "high" | "critical",
    seek_expert: Boolean(raw.seek_expert),
  });
}

type MarketPriceContext = {
  cropType: string;
  pricePerKg: number;
  market: string;
  trend: string | null;
};

function buildDataDrivenMarketAdvice(cropType: string, quantityKg: number, region: string, prices: MarketPriceContext[]) {
  const normalizedCrop = cropType.trim().toLowerCase();
  const cropPrices = prices.filter((price) => price.cropType.toLowerCase().includes(normalizedCrop));
  const relevantPrices = cropPrices.length > 0 ? cropPrices : prices;
  const ranked = [...relevantPrices].sort((a, b) => b.pricePerKg - a.pricePerKg);
  const bestPrice = ranked[0]?.pricePerKg ?? 3;
  const bestMarkets = ranked.slice(0, 3).map((price) => price.market);
  const risingMarkets = ranked.filter((price) => price.trend === "up").map((price) => price.market);

  return GetMarketAdviceResponse.parse({
    recommendation: `Current PNG price records show the strongest ${cropType} return at ${ranked[0]?.market ?? "major urban markets"} around K${bestPrice.toFixed(2)}/kg. Compare transport from ${region} before committing; if freight is high, use the best nearby buyer unless the city premium covers transport and handling.`,
    estimatedRevenue: Number((quantityKg * bestPrice).toFixed(2)),
    bestMarkets,
    optimalTiming: risingMarkets.length > 0 ? `Prioritize early morning sales in ${risingMarkets[0]} while the trend is rising.` : "Sell early morning on main market days, when buyers are most active and produce quality is strongest.",
    transportTips: "Pack in ventilated bags or crates, avoid overloading soft produce, and confirm PMV/truck cost before accepting a distant market price.",
  });
}

router.post("/ai/diagnose", async (req, res): Promise<void> => {
  const parsed = DiagnoseCropBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { cropType, symptoms, region, language } = parsed.data;
  const lang = language === "tok_pisin" ? "Tok Pisin (PNG Creole)" : "English";

  const prompt = `You are an agricultural extension officer in Papua New Guinea specializing in crop disease diagnosis.

A farmer in ${region ?? "PNG"} reports symptoms on their ${cropType} crop:
"${symptoms}"

Provide a diagnosis in ${lang}. Respond ONLY with a JSON object (no markdown, no code block) in this exact structure:
{
  "disease": "name of the most likely disease or pest",
  "confidence": "High / Medium / Low",
  "symptoms_matched": ["symptom 1", "symptom 2"],
  "treatment": "step-by-step treatment advice appropriate for small PNG farmers with limited resources",
  "prevention": "how to prevent this in future seasons",
  "urgency": "low / medium / high / critical",
  "seek_expert": true or false
}

Focus on diseases common to PNG tropical agriculture. Keep advice practical and actionable for smallholder farmers.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1000,
    messages: [{ role: "user", content: prompt }],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(content);
  } catch {
    raw = { disease: "Unable to determine", confidence: "Low", symptoms_matched: [], treatment: content, prevention: "Consult a local agricultural extension officer.", urgency: "medium", seek_expert: true };
  }

  const result = buildDiagnoseResult(raw, cropType);

  await db.insert(activityLogTable).values({
    type: "diagnosis_completed",
    description: `AI diagnosed ${cropType} issue in ${region ?? "PNG"}: ${result.disease}`,
    region: region ?? "PNG",
  });

  res.json(result);
});

router.post("/ai/diagnose-image", upload.single("image"), async (req, res): Promise<void> => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "No image provided" });
    return;
  }

  const { cropType, region, language, notes, identifyCrop } = req.body as {
    cropType?: string;
    region?: string;
    language?: string;
    notes?: string;
    identifyCrop?: string;
  };

  const lang = language === "tok_pisin" ? "Tok Pisin (PNG Creole)" : "English";
  const requestedCrop = cropType?.trim() || "unknown crop";
  const shouldIdentifyCrop = identifyCrop === "true" || !cropType?.trim();
  const base64 = file.buffer.toString("base64");
  const mimeType = file.mimetype;

  const prompt = `You are an expert agricultural pathologist for Papua New Guinea tropical crops.

Carefully examine this photo of a ${requestedCrop} crop from ${region ?? "PNG"}.
${shouldIdentifyCrop ? "The farmer is not sure what crop this is. First infer the most likely crop from the image, then diagnose the visible issue." : ""}
${notes?.trim() ? `The farmer also reports these field notes: "${notes.trim()}"` : ""}
Identify any diseases, pest damage, nutrient deficiencies, or other problems visible in the image.
Respond in ${lang}.

Respond ONLY with a JSON object (no markdown, no code block):
{
  "disease": "name of the disease, pest, or problem you see; if you inferred the crop, include the likely crop name",
  "confidence": "High / Medium / Low",
  "symptoms_matched": ["visual symptom 1", "visual symptom 2"],
  "treatment": "step-by-step treatment advice for PNG smallholder farmers",
  "prevention": "how to prevent this in future seasons",
  "urgency": "low / medium / high / critical",
  "seek_expert": true or false
}

If the image looks healthy, return disease: "No disease detected - plant looks healthy".`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 1000,
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}`, detail: "high" } },
          { type: "text", text: prompt },
        ],
      },
    ],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(content);
  } catch {
    raw = { disease: "Unable to analyze image", confidence: "Low", symptoms_matched: [], treatment: content, prevention: "Consult a local agricultural extension officer.", urgency: "medium", seek_expert: true };
  }

  const result = buildDiagnoseResult(raw, requestedCrop);

  await db.insert(activityLogTable).values({
    type: "diagnosis_completed",
    description: `AI photo-diagnosed ${requestedCrop} in ${region ?? "PNG"}: ${result.disease}`,
    region: region ?? "PNG",
  });

  res.json(result);
});

router.post("/ai/market-advice", async (req, res): Promise<void> => {
  const parsed = GetMarketAdviceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { cropType, quantityKg, region, targetMarket } = parsed.data;
  const dbPrices = await db.select().from(marketPricesTable).orderBy(marketPricesTable.cropType);
  const prices: MarketPriceContext[] = (dbPrices.length > 0 ? dbPrices.map((price) => ({
    cropType: price.cropType,
    pricePerKg: Number(price.pricePerKg),
    market: price.market,
    trend: price.trend,
  })) : pngMarketPriceBaseline).map((price) => ({
    cropType: price.cropType,
    pricePerKg: price.pricePerKg,
    market: price.market,
    trend: price.trend,
  }));
  const fallbackAdvice = buildDataDrivenMarketAdvice(cropType, quantityKg, region, prices);
  const currentMarketContext = prices
    .map((price) => `${price.cropType} | ${price.market} | K${price.pricePerKg.toFixed(2)}/kg | trend: ${price.trend ?? "stable"}`)
    .join("\n");

  const prompt = `You are a market advisor for smallholder farmers in Papua New Guinea.

A farmer in ${region} wants to sell ${quantityKg}kg of ${cropType}${targetMarket ? ` targeting ${targetMarket}` : ""}.

Use these current HarvestLink PNG market price records as the pricing source:
${currentMarketContext}

Respond ONLY with a JSON object (no markdown, no code block):
{
  "recommendation": "clear actionable advice in 2-3 sentences",
  "estimatedRevenue": <number in PGK>,
  "bestMarkets": ["market 1", "market 2", "market 3"],
  "optimalTiming": "when to sell for best price",
  "transportTips": "practical transport and logistics tips for PNG"
}

Do not invent prices outside the supplied records. Calculate estimatedRevenue from the best suitable price after considering the farmer region and transport practicality.`;

  if (!process.env.OPENAI_API_KEY) {
    res.json(fallbackAdvice);
    return;
  }

  let content = "{}";
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 600,
      messages: [{ role: "user", content: prompt }],
    });
    content = completion.choices[0]?.message?.content ?? "{}";
  } catch {
    res.json(fallbackAdvice);
    return;
  }

  let advice: Record<string, unknown>;
  try {
    advice = JSON.parse(content);
  } catch {
    advice = fallbackAdvice;
  }

  res.json(
    GetMarketAdviceResponse.parse({
      recommendation: String(advice.recommendation ?? ""),
      estimatedRevenue: Number(advice.estimatedRevenue ?? 0),
      bestMarkets: Array.isArray(advice.bestMarkets) ? advice.bestMarkets : [],
      optimalTiming: String(advice.optimalTiming ?? ""),
      transportTips: String(advice.transportTips ?? ""),
    })
  );
});

export default router;
