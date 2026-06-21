import { pgTable, serial, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const marketPricesTable = pgTable("market_prices", {
  id: serial("id").primaryKey(),
  cropType: text("crop_type").notNull(),
  pricePerKg: numeric("price_per_kg", { precision: 10, scale: 2 }).notNull(),
  market: text("market").notNull(),
  trend: text("trend"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMarketPriceSchema = createInsertSchema(marketPricesTable).omit({ id: true, updatedAt: true });
export type InsertMarketPrice = z.infer<typeof insertMarketPriceSchema>;
export type MarketPrice = typeof marketPricesTable.$inferSelect;
