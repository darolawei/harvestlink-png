import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, listingsTable, farmersTable, activityLogTable } from "@workspace/db";
import {
  CreateListingBody,
  GetListingParams,
  GetListingResponse,
  ListListingsQueryParams,
  ListListingsResponse,
  UpdateListingParams,
  UpdateListingBody,
  UpdateListingResponse,
  DeleteListingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toListingResponse(listing: typeof listingsTable.$inferSelect, farmerName: string) {
  return {
    id: listing.id,
    farmerId: listing.farmerId,
    farmerName,
    cropType: listing.cropType,
    quantityKg: Number(listing.quantityKg),
    pricePerKg: Number(listing.pricePerKg),
    region: listing.region,
    village: listing.village ?? null,
    description: listing.description ?? null,
    status: listing.status as "available" | "reserved" | "sold",
    harvestDate: listing.harvestDate ?? null,
    createdAt: listing.createdAt.toISOString(),
  };
}

router.get("/listings", async (req, res): Promise<void> => {
  const query = ListListingsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { crop_type, region, status } = query.data;

  const conditions = [];
  if (crop_type) conditions.push(eq(listingsTable.cropType, crop_type));
  if (region) conditions.push(eq(listingsTable.region, region));
  if (status) conditions.push(eq(listingsTable.status, status));

  const listings = await db
    .select({ listing: listingsTable, farmer: farmersTable })
    .from(listingsTable)
    .leftJoin(farmersTable, eq(listingsTable.farmerId, farmersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(listingsTable.createdAt);

  const mapped = listings.map(({ listing, farmer }) =>
    toListingResponse(listing, farmer?.name ?? "Unknown Farmer")
  );

  res.json(ListListingsResponse.parse(mapped));
});

router.post("/listings", async (req, res): Promise<void> => {
  const parsed = CreateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [farmer] = await db
    .select()
    .from(farmersTable)
    .where(eq(farmersTable.id, parsed.data.farmerId));

  if (!farmer) {
    res.status(404).json({ error: "Farmer not found" });
    return;
  }

  const [listing] = await db
    .insert(listingsTable)
    .values({
      ...parsed.data,
      quantityKg: String(parsed.data.quantityKg),
      pricePerKg: String(parsed.data.pricePerKg),
      status: "available",
    })
    .returning();

  await db.insert(activityLogTable).values({
    type: "listing_created",
    description: `${farmer.name} posted ${listing.quantityKg}kg of ${listing.cropType}`,
    region: listing.region,
  });

  res.status(201).json(GetListingResponse.parse(toListingResponse(listing, farmer.name)));
});

router.get("/listings/:id", async (req, res): Promise<void> => {
  const params = GetListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({ listing: listingsTable, farmer: farmersTable })
    .from(listingsTable)
    .leftJoin(farmersTable, eq(listingsTable.farmerId, farmersTable.id))
    .where(eq(listingsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  res.json(GetListingResponse.parse(toListingResponse(row.listing, row.farmer?.name ?? "Unknown")));
});

router.patch("/listings/:id", async (req, res): Promise<void> => {
  const params = UpdateListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateListingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.quantityKg !== undefined) updateData.quantityKg = String(parsed.data.quantityKg);
  if (parsed.data.pricePerKg !== undefined) updateData.pricePerKg = String(parsed.data.pricePerKg);
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;

  const [listing] = await db
    .update(listingsTable)
    .set(updateData)
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  if (parsed.data.status === "sold") {
    const [farmer] = await db.select().from(farmersTable).where(eq(farmersTable.id, listing.farmerId));
    await db.insert(activityLogTable).values({
      type: "listing_sold",
      description: `${listing.quantityKg}kg of ${listing.cropType} sold from ${listing.region}`,
      region: listing.region,
    });
  }

  const [row] = await db
    .select({ listing: listingsTable, farmer: farmersTable })
    .from(listingsTable)
    .leftJoin(farmersTable, eq(listingsTable.farmerId, farmersTable.id))
    .where(eq(listingsTable.id, params.data.id));

  res.json(UpdateListingResponse.parse(toListingResponse(row.listing, row.farmer?.name ?? "Unknown")));
});

router.delete("/listings/:id", async (req, res): Promise<void> => {
  const params = DeleteListingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [listing] = await db
    .delete(listingsTable)
    .where(eq(listingsTable.id, params.data.id))
    .returning();

  if (!listing) {
    res.status(404).json({ error: "Listing not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
