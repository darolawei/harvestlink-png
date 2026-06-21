import { Router, type IRouter } from "express";
import { db, marketPricesTable } from "@workspace/db";
import {
  CreateMarketPriceBody,
  ListMarketPricesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

export const pngMarketPriceBaseline = [
  { id: -1, cropType: "Sweet Potato", pricePerKg: 3.2, market: "Port Moresby - Gordons", trend: "up", updatedAt: new Date().toISOString() },
  { id: -2, cropType: "Sweet Potato", pricePerKg: 2.4, market: "Mt Hagen", trend: "stable", updatedAt: new Date().toISOString() },
  { id: -3, cropType: "Taro", pricePerKg: 4.5, market: "Lae Main Market", trend: "up", updatedAt: new Date().toISOString() },
  { id: -4, cropType: "Taro", pricePerKg: 3.8, market: "Kokopo Market", trend: "stable", updatedAt: new Date().toISOString() },
  { id: -5, cropType: "Cassava", pricePerKg: 2.7, market: "Madang Market", trend: "stable", updatedAt: new Date().toISOString() },
  { id: -6, cropType: "Bananas", pricePerKg: 2.9, market: "Port Moresby - Boroko", trend: "down", updatedAt: new Date().toISOString() },
  { id: -7, cropType: "Coffee", pricePerKg: 8.5, market: "Goroka Market", trend: "up", updatedAt: new Date().toISOString() },
  { id: -8, cropType: "Cocoa", pricePerKg: 7.2, market: "Kokopo Export Gate", trend: "up", updatedAt: new Date().toISOString() },
];

router.get("/market-prices", async (req, res): Promise<void> => {
  const prices = await db.select().from(marketPricesTable).orderBy(marketPricesTable.cropType);
  const mapped = prices.map((p) => ({
    ...p,
    pricePerKg: Number(p.pricePerKg),
    updatedAt: p.updatedAt.toISOString(),
  }));
  res.json(ListMarketPricesResponse.parse(mapped.length > 0 ? mapped : pngMarketPriceBaseline));
});

router.post("/market-prices", async (req, res): Promise<void> => {
  const parsed = CreateMarketPriceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [price] = await db
    .insert(marketPricesTable)
    .values({ ...parsed.data, pricePerKg: String(parsed.data.pricePerKg) })
    .returning();

  res.status(201).json({
    ...price,
    pricePerKg: Number(price.pricePerKg),
    updatedAt: price.updatedAt.toISOString(),
  });
});

export default router;
