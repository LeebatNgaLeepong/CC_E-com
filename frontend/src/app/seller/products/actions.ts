"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireActiveSeller } from "@/auth-guards";
import { getDb } from "@/db";
import {
  collections,
  orderItems,
  productAudit,
  productImages,
  products,
  variants,
} from "@/db/schema";

class OwnedProductNotFoundError extends Error {
  constructor() {
    super("Product not found");
  }
}

export async function loadMyProduct(productId: string) {
  const user = await requireActiveSeller();
  const id = z.string().uuid().safeParse(productId);
  if (!id.success) throw new OwnedProductNotFoundError();
  const db = await getDb();
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id.data), eq(products.sellerId, user.id)))
    .limit(1);
  if (!product) throw new OwnedProductNotFoundError();
  return { db, user, product };
}

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "product";
}

const detailsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  collectionId: z.string().uuid(),
  fit: z.string().trim().max(40),
  description: z.string().trim().max(2000).refine((value) => !/[<>]/.test(value), "HTML is not allowed"),
  tone: z.enum(["rose", "blush", "sage"]),
});

export async function createProduct(formData: FormData) {
  const user = await requireActiveSeller();
  const parsed = detailsSchema.safeParse({
    name: formData.get("name"),
    collectionId: formData.get("collectionId"),
    fit: formData.get("fit") ?? "",
    description: formData.get("description") ?? "",
    tone: formData.get("tone"),
  });
  if (!parsed.success) throw new Error("Please check the product details.");

  const db = await getDb();
  const [collection] = await db.select().from(collections).where(eq(collections.id, parsed.data.collectionId)).limit(1);
  if (!collection) throw new Error("Please choose a valid collection.");

  const baseSlug = slugify(parsed.data.name);
  let slug = baseSlug;
  let suffix = 2;
  while (await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1).then((rows) => rows.length)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const [created] = await db.insert(products).values({
    name: parsed.data.name,
    slug,
    collectionId: parsed.data.collectionId,
    fit: parsed.data.fit || null,
    description: parsed.data.description || null,
    tone: parsed.data.tone,
    sellerId: user.id,
    status: "draft",
  }).returning({ id: products.id });
  if (!created) throw new Error("Could not create the product.");

  await db.insert(productAudit).values({
    productId: created.id,
    userId: user.id,
    action: "created",
    detail: JSON.stringify({ name: parsed.data.name }),
  });
  revalidatePath("/seller/products");
  redirect(`/seller/products/${created.id}`);
}

export async function updateProductDetails(productId: string, formData: FormData) {
  const { db, user, product } = await loadMyProduct(productId);
  if (product.status === "archived") throw new Error("Restore the product before editing.");
  const parsed = detailsSchema.safeParse({
    name: formData.get("name"),
    collectionId: formData.get("collectionId"),
    fit: formData.get("fit") ?? "",
    description: formData.get("description") ?? "",
    tone: formData.get("tone"),
  });
  if (!parsed.success) throw new Error("Please check the product details.");

  await db.batch([
    db.update(products).set({ ...parsed.data, fit: parsed.data.fit || null, description: parsed.data.description || null, updatedAt: new Date() }).where(eq(products.id, product.id)),
    db.insert(productAudit).values({ productId: product.id, userId: user.id, action: "updated", detail: JSON.stringify(parsed.data) }),
  ]);
  revalidatePath(`/seller/products/${product.id}`);
  revalidatePath("/seller/products");
}

export async function setProductStatus(productId: string, status: "draft" | "published" | "archived") {
  const { db, user, product } = await loadMyProduct(productId);
  if (status === "draft") {
    if (product.status === "archived") {
      await db.update(products).set({ status: "draft", updatedAt: new Date() }).where(eq(products.id, product.id));
    } else {
      await db.update(products).set({ status: "draft", updatedAt: new Date() }).where(eq(products.id, product.id));
    }
  } else if (status === "published") {
    const [variant] = await db.select({ id: variants.id }).from(variants).where(and(eq(variants.productId, product.id), isNull(variants.archivedAt), sql`${variants.priceCents} > 0`)).limit(1);
    const [images] = await db.select({ id: productImages.id }).from(productImages).where(eq(productImages.productId, product.id)).limit(1);
    const noAlt = await db.select({ id: productImages.id }).from(productImages).where(and(eq(productImages.productId, product.id), sql`length(trim(${productImages.alt})) < 5`)).limit(1);
    if (!product.name || !product.collectionId || !variant || noAlt.length || !images) throw new Error("The publish checklist is not complete.");
    await db.update(products).set({ status: "published", updatedAt: new Date() }).where(eq(products.id, product.id));
  } else if (status === "archived") {
    const [ordered] = await db.select({ id: orderItems.id }).from(orderItems).innerJoin(variants, eq(orderItems.variantId, variants.id)).where(eq(variants.productId, product.id)).limit(1);
    if (ordered) {
      await db.update(products).set({ status: "archived", updatedAt: new Date() }).where(eq(products.id, product.id));
    } else {
      await db.delete(products).where(eq(products.id, product.id));
    }
  }
  await db.insert(productAudit).values({
    productId: product.id,
    userId: user.id,
    action: status === "published" ? "published" : status === "archived" ? "archived" : "unpublished",
  });
  revalidatePath("/seller/products");
  revalidatePath(`/seller/products/${product.id}`);
}

export async function saveVariants(productId: string, rows: Array<{ id?: string; color: string; size: string; pricePesos: string; stock: number; seenStock: number }>) {
  const { db, user, product } = await loadMyProduct(productId);
  if (product.status === "archived") throw new Error("Restore the product before editing.");
  if (rows.length > 80) throw new Error("A product can have at most 80 variants.");

  const seen = new Map<string, number>();
  for (const row of rows) {
    const color = z.string().trim().min(1).max(30).parse(row.color);
    const size = z.string().trim().min(1).max(10).parse(row.size);
    const key = `${color.toLowerCase()}|${size.toLowerCase()}`;
    if (seen.has(key)) throw new Error("Duplicate color and size combinations are not allowed.");
    seen.set(key, 1);
  }

  const statements = [];
  for (const row of rows) {
    const pesos = z.string().regex(/^\d+(?:\.\d{1,2})?$/).parse(row.pricePesos);
    const [whole, fraction = ""] = pesos.split(".");
    const priceCents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(priceCents) || priceCents < 100 || priceCents > 100000000) throw new Error("Enter a valid price.");
    const stock = z.number().int().min(0).max(99999).parse(row.stock);
    const seenStock = z.number().int().min(0).max(99999).parse(row.seenStock);
    const sku = `${product.slug}-${row.color}-${row.size}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");

    if (row.id) {
      const [existing] = await db.select().from(variants).where(and(eq(variants.id, z.string().uuid().parse(row.id)), eq(variants.productId, product.id))).limit(1);
      if (!existing) throw new OwnedProductNotFoundError();
      const delta = stock - seenStock;
      const nextStock = existing.stock + delta;
      if (nextStock < 0) throw new Error(`Stock cannot go below zero for ${row.color} / ${row.size}.`);
      statements.push(db.update(variants).set({ priceCents, stock: nextStock }).where(eq(variants.id, existing.id)));
    } else {
      statements.push(db.insert(variants).values({
        productId: product.id,
        sku,
        color: row.color,
        size: row.size,
        priceCents,
        stock,
      }));
    }
  }
  if (statements.length) {
    await (db.batch as unknown as (items: unknown[]) => Promise<unknown[]>)(statements);
  }
  await db.update(products).set({ updatedAt: new Date() }).where(eq(products.id, product.id));
  await db.insert(productAudit).values({ productId: product.id, userId: user.id, action: "stock_adjusted", detail: JSON.stringify({ count: rows.length }) });
  revalidatePath(`/seller/products/${product.id}`);
  revalidatePath("/seller/products");
}

export async function removeVariant(productId: string, variantId: string) {
  const { db, user, product } = await loadMyProduct(productId);
  const id = z.string().uuid().parse(variantId);
  const [variant] = await db.select().from(variants).where(and(eq(variants.id, id), eq(variants.productId, product.id))).limit(1);
  if (!variant) throw new OwnedProductNotFoundError();
  const [ordered] = await db.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.variantId, variant.id)).limit(1);
  if (ordered) {
    await db.update(variants).set({ archivedAt: new Date() }).where(eq(variants.id, variant.id));
  } else {
    await db.delete(variants).where(eq(variants.id, variant.id));
  }
  await db.insert(productAudit).values({
    productId: product.id,
    userId: user.id,
    action: "stock_adjusted",
    detail: JSON.stringify({ variantId: variant.id, archived: Boolean(ordered) }),
  });
  revalidatePath(`/seller/products/${product.id}`);
  revalidatePath("/seller/products");
}
