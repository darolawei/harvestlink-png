import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const weatherAlertsTable = pgTable("weather_alerts", {
  id: serial("id").primaryKey(),
  region: text("region").notNull(),
  alertType: text("alert_type").notNull(),
  severity: text("severity").notNull().default("low"),
  message: text("message").notNull(),
  issuedAt: timestamp("issued_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"),
});

export const insertWeatherAlertSchema = createInsertSchema(weatherAlertsTable).omit({ id: true, issuedAt: true });
export type InsertWeatherAlert = z.infer<typeof insertWeatherAlertSchema>;
export type WeatherAlert = typeof weatherAlertsTable.$inferSelect;
