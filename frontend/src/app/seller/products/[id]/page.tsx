import { notFound } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { auth } from "@/auth";
import { collections, productImages, products, variants } from "@/db/schema";
import { setProductStatus, updateProductDetails } from "../actions";
import VariantEditor from "@/components/seller/VariantEditor";

export default async function SellerProductEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session || session.user.role !== "seller") notFound();
  const db = await getDb();
  const [product] = await db.select().from(products).where(and(eq(products.id, id), eq(products.sellerId, session.user.id))).limit(1);
  if (!product) notFound();
  const collectionRows = await db.select().from(collections).orderBy(collections.name);
  const variantRows = await db.select().from(variants).where(and(eq(variants.productId, product.id), isNull(variants.archivedAt))).orderBy(variants.color, variants.size);
  const imageRows = await db.select().from(productImages).where(eq(productImages.productId, product.id)).orderBy(productImages.position);

  const checklist = {
    basics: Boolean(product.name && product.collectionId),
    variant: variantRows.some((row) => row.priceCents > 0),
    image: imageRows.length > 0,
    alt: imageRows.length > 0 && imageRows.every((row) => row.alt.trim().length >= 5),
  };
  const canPublish = Object.values(checklist).every(Boolean);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-bloom-deep">{product.status}</p><h1 className="mt-2 font-serif text-5xl">{product.name}</h1></div>
        {product.status !== "archived" ? <a className="rounded-control border border-line px-4 py-3" href={`/product/${product.slug}?preview=1`} target="_blank" rel="noreferrer">Preview</a> : null}
      </div>
      <div className="mt-8 grid gap-6">
        <section className="rounded-card border border-line bg-card p-6"><h2 className="font-serif text-2xl">Details</h2>
          <form action={updateProductDetails.bind(null, product.id)} className="mt-5 grid gap-5 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold">Name<input name="name" defaultValue={product.name} required minLength={2} maxLength={80} className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
            <label className="grid gap-2 text-sm font-semibold">Collection<select name="collectionId" defaultValue={product.collectionId ?? ""} required className="min-h-11 rounded-control border border-line bg-surface px-4">{collectionRows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
            <label className="grid gap-2 text-sm font-semibold">Fit<input name="fit" defaultValue={product.fit ?? ""} maxLength={40} className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
            <label className="grid gap-2 text-sm font-semibold">Placeholder color<select name="tone" defaultValue={product.tone} className="min-h-11 rounded-control border border-line bg-surface px-4"><option value="rose">Rose</option><option value="blush">Blush</option><option value="sage">Sage</option></select></label>
            <label className="grid gap-2 text-sm font-semibold md:col-span-2">Description<textarea name="description" defaultValue={product.description ?? ""} maxLength={2000} rows={5} className="rounded-control border border-line bg-surface px-4 py-3" /></label>
            <button className="btn-primary justify-self-start" type="submit">Save details</button>
          </form>
        </section>
        <section className="rounded-card border border-line bg-card p-6"><h2 className="font-serif text-2xl">Variants and stock</h2><div className="mt-5"><VariantEditor productId={product.id} initial={variantRows.map((row) => ({ id: row.id, color: row.color, size: row.size, pricePesos: (row.priceCents / 100).toFixed(2), stock: row.stock, seenStock: row.stock }))} /></div></section>
        <section className="rounded-card border border-line bg-card p-6">
          <h2 className="font-serif text-2xl">Images</h2>
          <form action={`/seller/products/${product.id}/images`} method="post" encType="multipart/form-data" className="mt-5 grid gap-4 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-semibold">Image<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="min-h-11" /></label>
            <label className="grid gap-2 text-sm font-semibold">Alt text<input name="alt" required minLength={5} maxLength={300} placeholder="Sage shirt with chest pocket" className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
            <label className="grid gap-2 text-sm font-semibold">Color (optional)<input name="color" maxLength={30} className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
            <button className="btn-primary justify-self-start" type="submit">Upload image</button>
          </form>
          {imageRows.length ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {imageRows.map((image) => (
                <div key={image.id} className="overflow-hidden rounded-card border border-line">
                  <img src={image.storageKey ? `/media/${image.storageKey}` : image.url} alt={image.alt} className="aspect-[4/5] w-full object-cover" />
                  <p className="p-3 text-xs text-ink-soft">{image.alt}</p>
                </div>
              ))}
            </div>
          ) : <p className="mt-5 text-sm text-ink-soft">No images uploaded yet.</p>}
        </section>
        <section className="rounded-card border border-line bg-card p-6"><h2 className="font-serif text-2xl">Publish</h2>
          <ul className="mt-5 grid gap-2 text-sm">{[
            ["Name and collection", checklist.basics],
            ["At least one priced variant", checklist.variant],
            ["At least one image", checklist.image],
            ["Alt text on every image", checklist.alt],
          ].map(([label, done]) => <li key={String(label)}>{done ? "✓" : "○"} {label}</li>)}</ul>
          <div className="mt-6 flex flex-wrap gap-3">
            {product.status !== "published" ? <form action={setProductStatus.bind(null, product.id, "published")}><button disabled={!canPublish} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50" type="submit">Publish</button></form> : <form action={setProductStatus.bind(null, product.id, "draft")}><button className="rounded-control border border-line px-4 py-3" type="submit">Unpublish</button></form>}
            {product.status === "archived" ? <form action={setProductStatus.bind(null, product.id, "draft")}><button className="btn-primary" type="submit">Restore to draft</button></form> : <form action={setProductStatus.bind(null, product.id, "archived")}><button className="min-h-11 rounded-control border border-red-300 px-4 py-3 text-red-700" type="submit">Archive</button></form>}
          </div>
        </section>
      </div>
    </div>
  );
}
