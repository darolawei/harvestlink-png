import { Router, type IRouter } from "express";
import { db, weatherAlertsTable } from "@workspace/db";
import { ListWeatherAlertsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/weather-alerts", async (req, res): Promise<void> => {
  const alerts = await db.select().from(weatherAlertsTable).orderBy(weatherAlertsTable.issuedAt);
  const mapped = alerts.map((a) => ({
    ...a,
    severity: a.severity as "low" | "medium" | "high",
    issuedAt: a.issuedAt.toISOString(),
    expiresAt: a.expiresAt ? a.expiresAt.toISOString() : null,
  }));
  res.json(ListWeatherAlertsResponse.parse(mapped));
});

export default router;
