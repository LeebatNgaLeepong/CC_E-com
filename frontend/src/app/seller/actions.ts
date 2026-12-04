"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveSeller } from "@/auth-guards";
import { getDb } from "@/db";
import { productAudit, products, sellerProfiles, variants } from "@/db/schema";

export async function updateVariantStock(_state: { error: string } | null, formData: FormData) {
  try {
    const user = await requireActiveSeller();
    const variantId = z.string().uuid().parse(formData.get("variantId"));
    const stock = z.coerce.number().int().min(0).max(99999).parse(formData.get("stock"));
    const db = await getDb();
    const [owned] = await db
      .select({ variantId: variants.id, productId: products.id })
      .from(variants)
      .innerJoin(products, eq(variants.productId, products.id))
      .where(and(eq(variants.id, variantId), eq(products.sellerId, user.id)))
      .limit(1);
    if (!owned) return { error: "This variant could not be found." };
    await db.update(variants).set({ stock }).where(eq(variants.id, owned.variantId));
    await db.insert(productAudit).values({
      productId: owned.productId,
      userId: user.id,
      action: "stock_adjusted",
      detail: JSON.stringify({ variantId: owned.variantId, stock }),
    });
    revalidatePath("/seller");
    revalidatePath("/seller/inventory");
    revalidatePath("/seller/products");
    return null;
  } catch {
    return { error: "Could not save this stock quantity." };
  }
}

export async function updateSellerProfile(formData: FormData) {
  const user = await requireActiveSeller();
  const shopName = z.string().trim().min(2).max(80).parse(formData.get("shopName"));
  const db = await getDb();
  const [profile] = await db.select({ id: sellerProfiles.id }).from(sellerProfiles).where(eq(sellerProfiles.userId, user.id)).limit(1);
  if (profile) {
    await db.update(sellerProfiles).set({ shopName }).where(eq(sellerProfiles.id, profile.id));
  } else {
    await db.insert(sellerProfiles).values({ userId: user.id, shopName });
  }
  revalidatePath("/seller");
  revalidatePath("/seller/settings");
}
