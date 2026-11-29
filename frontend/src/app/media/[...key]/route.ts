import { eq, or } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDb } from "@/db";
import { productImages } from "@/db/schema";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const storageKey = key.join("/");
  const db = await getDb();
  const [image] = await db.select({ id: productImages.id }).from(productImages)
    .where(or(eq(productImages.storageKey, storageKey), eq(productImages.cutoutKey, storageKey)))
    .limit(1);
  if (!image) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { env } = await getCloudflareContext({ async: true });
  const object = await env.PRODUCT_IMAGES.get(storageKey);
  if (!object) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const contentType = storageKey.toLowerCase().endsWith(".png") ? "image/png"
    : storageKey.toLowerCase().endsWith(".webp") ? "image/webp"
    : "image/jpeg";
  return new NextResponse(object.body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
