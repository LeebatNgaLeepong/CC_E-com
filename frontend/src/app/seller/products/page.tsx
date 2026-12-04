import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { productImages, products, users, variants } from "@/db/schema";

export default async function SellerProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "seller") redirect("/login?as=seller");
  const params = await searchParams;
  const db = await getDb();
  const [user] = await db.select({ status: users.status }).from(users).where(eq(users.id, session.user.id)).limit(1);
  if (!user || user.status !== "active") redirect("/login?as=seller");

  const status = params.status === "all" ? null : params.status === "archived" ? "archived" : null;
  const conditions = [eq(products.sellerId, session.user.id)];
  if (status) conditions.push(eq(products.status, status));
  else if (!params.status) conditions.push(inArray(products.status, ["draft", "published"]));
  if (params.q?.trim()) conditions.push(sql`instr(lower(${products.name}), lower(${params.q.trim()})) > 0`);

  const rows = await db.select().from(products).where(and(...conditions)).orderBy(desc(products.updatedAt), asc(products.name));
  const ids = rows.map((row) => row.id);
  const variantsRows = ids.length ? await db.select().from(variants).where(and(inArray(variants.productId, ids), sql`${variants.archivedAt} is null`)) : [];
  const images = ids.length ? await db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.position)) : [];

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-bloom-deep">Catalog</p>
          <h1 className="mt-2 font-serif text-5xl">Products</h1>
        </div>
        <Link className="btn-primary" href="/seller/products/new">New product</Link>
      </div>
      <form className="mt-8 flex flex-wrap gap-3" action="/seller/products">
        <label className="flex min-w-64 flex-1 flex-col gap-2 text-sm font-semibold">
          Search
          <input name="q" defaultValue={params.q ?? ""} className="min-h-11 rounded-control border border-line bg-card px-4" />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Status
          <select name="status" defaultValue={params.status ?? ""} className="min-h-11 rounded-control border border-line bg-card px-4">
            <option value="">Draft and published</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </select>
        </label>
        <button className="btn-secondary self-end" type="submit">Filter</button>
      </form>
      {rows.length === 0 ? (
        <div className="mt-10 rounded-card border border-line bg-card p-10 text-center">
          <p className="text-ink-soft">Create a draft and add variants and images to prepare it for the shop.</p>
          <Link className="btn-primary mt-5 inline-flex" href="/seller/products/new">New product</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {rows.map((product) => {
            const productVariants = variantsRows.filter((row) => row.productId === product.id);
            const image = images.find((row) => row.productId === product.id);
            const stock = productVariants.reduce((sum, row) => sum + row.stock, 0);
            const prices = productVariants.map((row) => row.priceCents);
            const low = productVariants.some((row) => row.stock > 0 && row.stock <= 3);
            const soldOut = productVariants.length > 0 && productVariants.every((row) => row.stock === 0);
            return (
              <Link key={product.id} href={`/seller/products/${product.id}`} className="grid min-h-24 grid-cols-[72px_1fr] items-center gap-4 rounded-card border border-line bg-card p-3 sm:grid-cols-[72px_1.5fr_1fr_1fr_1fr]">
                <div className="h-[72px] w-[72px] overflow-hidden rounded-control bg-surface">
                  {image ? <img src={image.storageKey ? `/media/${image.storageKey}` : image.url} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div>
                  <p className="font-semibold">{product.name}</p>
                  <p className="mt-1 text-xs text-ink-soft">{product.status}</p>
                </div>
                <p className="text-sm">{prices.length ? `₱${Math.min(...prices) / 100}${prices.length > 1 ? `–₱${Math.max(...prices) / 100}` : ""}` : "No price"}</p>
                <p className="text-sm">{stock} in stock</p>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  {low ? <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-900">Low stock</span> : null}
                  {soldOut ? <span className="rounded-full bg-red-100 px-2 py-1 text-red-900">Sold out</span> : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
