import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import bcryptjs from "bcryptjs";
import { eq } from "drizzle-orm";

for (const file of [
  resolve(process.cwd(), "../../.env"),
  resolve(process.cwd(), "../../.env.local"),
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), ".env.local"),
]) {
  if (!existsSync(file)) {
    continue;
  }

  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    const separatorIndex = trimmed.indexOf("=");

    if (!trimmed || trimmed.startsWith("#") || separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();

    if (key && process.env[key] === undefined) {
      process.env[key] = rawValue.replace(/^(['"])(.*)\1$/, "$2");
    }
  }
}

const demoPassword = "DemoPass123";

const { db, pool, farmersTable, usersTable } = await import("@workspace/db");

const farmerProfiles = [
  {
    username: "malia_kaukau",
    email: "malia.kaukau@demo.harvestlink.pg",
    displayName: "Malia Kaukau",
    region: "Eastern Highlands",
    village: "Goroka",
    phone: "+675 7210 0141",
    cropTypes: ["Coffee", "Sweet Potato", "Cabbage"],
    bio: "Smallholder farmer growing coffee and vegetables for Goroka market.",
  },
  {
    username: "joseph_taro",
    email: "joseph.taro@demo.harvestlink.pg",
    displayName: "Joseph Taro",
    region: "Morobe",
    village: "Markham Valley",
    phone: "+675 7344 2086",
    cropTypes: ["Taro", "Banana", "Peanut"],
    bio: "Supplies taro and bananas to roadside buyers near Lae.",
  },
  {
    username: "linda_cocoa",
    email: "linda.cocoa@demo.harvestlink.pg",
    displayName: "Linda Wari",
    region: "East New Britain",
    village: "Kokopo",
    phone: "+675 7123 6632",
    cropTypes: ["Cocoa", "Coconut", "Cassava"],
    bio: "Cocoa grower testing AI diagnosis for pod disease and pest issues.",
  },
  {
    username: "peter_yam",
    email: "peter.yam@demo.harvestlink.pg",
    displayName: "Peter Nali",
    region: "Madang",
    village: "Bogia",
    phone: "+675 7288 4570",
    cropTypes: ["Yam", "Cassava", "Watermelon"],
    bio: "Family farm coordinating weekly produce deliveries into Madang town.",
  },
  {
    username: "grace_rice",
    email: "grace.rice@demo.harvestlink.pg",
    displayName: "Grace Buka",
    region: "Central",
    village: "Sogeri",
    phone: "+675 7002 9184",
    cropTypes: ["Rice", "Pineapple", "Tomato"],
    bio: "Peri-urban farmer selling fresh produce to Port Moresby buyers.",
  },
] as const;

const buyers = [
  ["lae_fresh_market", "Lae Fresh Market", "buyer", "Morobe"],
  ["pom_hotel_supply", "POM Hotel Supply", "buyer", "National Capital District"],
  ["highlands_food_hub", "Highlands Food Hub", "buyer", "Western Highlands"],
  ["kokopo_cocoa_buyers", "Kokopo Cocoa Buyers", "buyer", "East New Britain"],
  ["madang_wholesale", "Madang Wholesale Produce", "buyer", "Madang"],
] as const;

const officers = [
  ["officer_anna", "Anna Kila", "officer", "Central"],
  ["officer_samuel", "Samuel Dika", "officer", "Eastern Highlands"],
  ["officer_miriam", "Miriam Toma", "officer", "Morobe"],
  ["officer_ben", "Ben Amini", "officer", "East New Britain"],
  ["officer_roselyn", "Roselyn Wau", "officer", "Madang"],
] as const;

async function findUser(username: string) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
  return user;
}

async function findFarmerByPhone(phone: string) {
  const [farmer] = await db.select().from(farmersTable).where(eq(farmersTable.phone, phone)).limit(1);
  return farmer;
}

async function main() {
  const passwordHash = await bcryptjs.hash(demoPassword, 10);

  for (const farmer of farmerProfiles) {
    let farmerRow = await findFarmerByPhone(farmer.phone);

    if (!farmerRow) {
      [farmerRow] = await db
        .insert(farmersTable)
        .values({
          name: farmer.displayName,
          region: farmer.region,
          village: farmer.village,
          phone: farmer.phone,
          cropTypes: [...farmer.cropTypes],
          bio: farmer.bio,
        })
        .returning();
    }

    const existingUser = await findUser(farmer.username);
    if (!existingUser) {
      await db.insert(usersTable).values({
        username: farmer.username,
        email: farmer.email,
        passwordHash,
        role: "farmer",
        farmerId: farmerRow.id,
        displayName: farmer.displayName,
        region: farmer.region,
      });
      continue;
    }

    if (!existingUser.farmerId) {
      await db.update(usersTable).set({ farmerId: farmerRow.id }).where(eq(usersTable.id, existingUser.id));
    }
  }

  for (const [username, displayName, role, region] of [...buyers, ...officers]) {
    const existingUser = await findUser(username);

    if (existingUser) {
      continue;
    }

    await db.insert(usersTable).values({
      username,
      email: `${username}@demo.harvestlink.pg`,
      passwordHash,
      role,
      displayName,
      region,
    });
  }

  console.log("Seeded demo users.");
  console.log(`Password for all demo accounts: ${demoPassword}`);
  console.log("Farmer accounts: " + farmerProfiles.map((user) => user.username).join(", "));
  console.log("Buyer accounts: " + buyers.map(([username]) => username).join(", "));
  console.log("Officer accounts: " + officers.map(([username]) => username).join(", "));
}

try {
  await main();
} finally {
  await pool.end();
}
