import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { products, users, variants } from "@/db/schema";
import { setAdminProductStatus } from "./actions";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ status?: string; seller?: string }> }) {
  const params = await searchParams;
  const db = await getDb();
  const sellerRows = await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.role, "seller")).orderBy(asc(users.name));
  const conditions = [];
  if (params.status && ["draft", "published", "archived"].includes(params.status)) conditions.push(eq(products.status, params.status as "draft" | "published" | "archived"));
  if (params.seller) conditions.push(eq(products.sellerId, params.seller));
  const rows = await db.select({
    id: products.id,
    name: products.name,
    status: products.status,
    sellerId: products.sellerId,
  }).from(products).where(conditions.length ? and(...conditions) : undefined).orderBy(desc(products.updatedAt));
  const variantRows = await db.select({ productId: variants.productId, stock: variants.stock }).from(variants).where(sql`${variants.archivedAt} is null`);

  return (
    <div>
      <h1 className="font-serif text-5xl">Products</h1>
      <form className="mt-8 flex flex-wrap gap-3" action="/admin/products">
        <label className="grid gap-2 text-sm font-semibold">Status<select name="status" defaultValue={params.status ?? ""} className="min-h-11 rounded-control border border-line bg-card px-4"><option value="">All</option><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
        <label className="grid gap-2 text-sm font-semibold">Seller<select name="seller" defaultValue={params.seller ?? ""} className="min-h-11 rounded-control border border-line bg-card px-4"><option value="">All sellers</option>{sellerRows.map((seller) => <option key={seller.id} value={seller.id}>{seller.name ?? seller.email}</option>)}</select></label>
        <button className="btn-primary self-end" type="submit">Filter</button>
      </form>
      <div className="mt-8 grid gap-4">
        {rows.map((product) => {
          const seller = sellerRows.find((row) => row.id === product.sellerId);
          const stock = variantRows.filter((row) => row.productId === product.id).reduce((sum, row) => sum + row.stock, 0);
          return (
            <article key={product.id} className="grid gap-3 rounded-card border border-line bg-card p-5 md:grid-cols-[1fr_1fr_160px_auto] md:items-center">
              <div><p className="font-semibold">{product.name}</p><p className="text-sm text-ink-soft">{product.status}</p></div>
              <p className="text-sm">{seller?.name ?? seller?.email ?? "Store-owned"}</p>
              <p className="text-sm">{stock} in stock</p>
              <div className="flex gap-2">
                {product.status === "published" ? <form action={setAdminProductStatus.bind(null, product.id, "draft")}><button className="min-h-11 rounded-control border border-line px-3" type="submit">Unpublish</button></form> : null}
                {product.status !== "archived" ? <form action={setAdminProductStatus.bind(null, product.id, "archived")}><button className="min-h-11 rounded-control border border-red-300 px-3 text-red-700" type="submit">Archive</button></form> : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
