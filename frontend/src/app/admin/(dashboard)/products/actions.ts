"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/auth-guards";
import { getDb } from "@/db";
import { productAudit, products } from "@/db/schema";

export async function setAdminProductStatus(productId: string, status: "draft" | "archived") {
  const admin = await requireAdmin();
  const id = z.string().uuid().parse(productId);
  const next = z.enum(["draft", "archived"]).parse(status);
  const db = await getDb();
  await db.batch([
    db.update(products).set({ status: next, updatedAt: new Date() }).where(eq(products.id, id)),
    db.insert(productAudit).values({
      productId: id,
      userId: admin.id,
      action: next === "archived" ? "archived" : "unpublished",
    }),
  ]);
  revalidatePath("/admin/products");
  revalidatePath("/seller/products");
  revalidatePath("/shop");
}
