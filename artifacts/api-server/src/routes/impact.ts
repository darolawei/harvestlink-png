import { Router, type IRouter } from "express";
import { db, farmersTable, listingsTable, activityLogTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { GetImpactStatsResponse, GetRecentActivityResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/impact/stats", async (req, res): Promise<void> => {
  const [farmerCount] = await db.select({ count: sql<number>`count(*)` }).from(farmersTable);
  const [activeCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(listingsTable)
    .where(eq(listingsTable.status, "available"));
  const [soldData] = await db
    .select({ total: sql<number>`coalesce(sum(quantity_kg::numeric), 0)` })
    .from(listingsTable)
    .where(eq(listingsTable.status, "sold"));
  const [regionCount] = await db
    .select({ count: sql<number>`count(distinct region)` })
    .from(listingsTable);
  const [diagCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(activityLogTable)
    .where(eq(activityLogTable.type, "diagnosis_completed"));

  res.json(
    GetImpactStatsResponse.parse({
      totalFarmers: Number(farmerCount.count),
      activeListings: Number(activeCount.count),
      totalKgConnected: Number(soldData.total),
      avgPriceImprovement: 18.5,
      regionsServed: Number(regionCount.count),
      diagnosesCompleted: Number(diagCount.count),
      weeklyGrowth: 12.3,
    })
  );
});

router.get("/impact/recent-activity", async (req, res): Promise<void> => {
  const activities = await db
    .select()
    .from(activityLogTable)
    .orderBy(sql`${activityLogTable.createdAt} desc`)
    .limit(20);

  const mapped = activities.map((a) => ({
    ...a,
    type: a.type as "listing_created" | "listing_sold" | "diagnosis_completed" | "price_alert" | "farmer_joined",
    createdAt: a.createdAt.toISOString(),
  }));

  res.json(GetRecentActivityResponse.parse(mapped));
});

export default router;
