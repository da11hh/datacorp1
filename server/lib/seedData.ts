import { db } from "../db";
import { tenantsRegistry } from "@shared/schema";
import { eq } from "drizzle-orm";

export const DEMO_TENANT_ID = "00000000-0000-0000-0000-000000000001";

export async function seedDemoTenant() {
  try {
    const existing = await db
      .select()
      .from(tenantsRegistry)
      .where(eq(tenantsRegistry.id, DEMO_TENANT_ID))
      .limit(1);

    if (existing.length > 0) {
      console.log("✓ Demo tenant already exists");
      return existing[0];
    }

    const result = await db
      .insert(tenantsRegistry)
      .values({
        id: DEMO_TENANT_ID,
        slug: "demo",
        companyName: "Demo Corporation",
        isActive: true,
      })
      .returning();

    console.log("✓ Demo tenant created successfully");
    return result[0];
  } catch (error) {
    console.error("Error seeding demo tenant:", error);
    throw error;
  }
}
