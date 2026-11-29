import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireActiveSeller } from "@/auth-guards";
import { getDb } from "@/db";
import { productAudit, productImages, products } from "@/db/schema";

function detectType(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireActiveSeller();
    const { id } = await params;
    const db = await getDb();
    const [product] = await db.select().from(products).where(and(eq(products.id, id), eq(products.sellerId, user.id))).limit(1);
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const form = await request.formData();
    const file = form.get("file");
    const alt = String(form.get("alt") ?? "").trim();
    const color = String(form.get("color") ?? "").trim() || null;
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "The image is larger than 5 MB." }, { status: 400 });
    if (alt.length < 5) return NextResponse.json({ error: "Alt text must be at least 5 characters." }, { status: 400 });

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectType(bytes);
    if (!type) return NextResponse.json({ error: "Only JPEG, PNG and WebP images are allowed." }, { status: 400 });

    const count = await db.select({ id: productImages.id }).from(productImages).where(eq(productImages.productId, product.id));
    if (count.length >= 8) return NextResponse.json({ error: "A product can have at most 8 images." }, { status: 400 });

    const randomId = crypto.randomUUID();
    const storageKey = `products/${product.id}/${randomId}.${type.ext}`;
    const { env } = await getCloudflareContext({ async: true });
    await env.PRODUCT_IMAGES.put(storageKey, bytes, { httpMetadata: { contentType: type.mime } });
    const position = count.length;
    await db.batch([
      db.insert(productImages).values({ productId: product.id, storageKey, url: `/media/${storageKey}`, alt, color, position }),
      db.insert(productAudit).values({ productId: product.id, userId: user.id, action: "image_added", detail: JSON.stringify({ storageKey, alt, color }) }),
      db.update(products).set({ updatedAt: new Date() }).where(eq(products.id, product.id)),
    ]);
    return NextResponse.json({ ok: true, key: storageKey });
  } catch {
    return NextResponse.json({ error: "Could not upload the image." }, { status: 400 });
  }
}
