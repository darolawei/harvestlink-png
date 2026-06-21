import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, farmersTable } from "@workspace/db";
import {
  CreateFarmerBody,
  GetFarmerParams,
  GetFarmerResponse,
  ListFarmersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/farmers", async (req, res): Promise<void> => {
  const farmers = await db.select().from(farmersTable).orderBy(farmersTable.createdAt);
  const mapped = farmers.map((f) => ({
    ...f,
    cropTypes: f.cropTypes ?? [],
  }));
  res.json(ListFarmersResponse.parse(mapped));
});

router.post("/farmers", async (req, res): Promise<void> => {
  const parsed = CreateFarmerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { cropTypes, ...rest } = parsed.data;
  const [farmer] = await db
    .insert(farmersTable)
    .values({ ...rest, cropTypes: cropTypes ?? [] })
    .returning();

  res.status(201).json(GetFarmerResponse.parse({ ...farmer, cropTypes: farmer.cropTypes ?? [] }));
});

router.get("/farmers/:id", async (req, res): Promise<void> => {
  const params = GetFarmerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [farmer] = await db
    .select()
    .from(farmersTable)
    .where(eq(farmersTable.id, params.data.id));

  if (!farmer) {
    res.status(404).json({ error: "Farmer not found" });
    return;
  }

  res.json(GetFarmerResponse.parse({ ...farmer, cropTypes: farmer.cropTypes ?? [] }));
});

export default router;
