import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { products, variants } from "@/db/schema";
import StockEditForm from "@/components/seller/StockEditForm";

export const metadata = { title: "Inventory" };

export default async function SellerInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ low?: string }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "seller") redirect("/login?as=seller");
  const params = await searchParams;
  const db = await getDb();
  const ownedProducts = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(eq(products.sellerId, session.user.id));
  const ids = ownedProducts.map((row) => row.id);
  let rows = ids.length
    ? await db
        .select({ id: variants.id, productId: variants.productId, size: variants.size, color: variants.color, sku: variants.sku, stock: variants.stock })
        .from(variants)
        .where(and(inArray(variants.productId, ids), isNull(variants.archivedAt)))
        .orderBy(asc(variants.color), asc(variants.size))
    : [];
  if (params.low === "1") rows = rows.filter((row) => row.stock <= 3);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-bloom-deep">Catalog</p><h1 className="mt-2 font-serif text-5xl">Inventory</h1></div>
        <a href="/seller/inventory" className={`btn-secondary ${params.low !== "1" ? "bg-sage/20" : ""}`}>All stock</a>
      </div>
      <div className="mt-8 flex gap-3">
        <a href="/seller/inventory?low=1" className={`btn-secondary ${params.low === "1" ? "bg-sage/20" : ""}`}>Low stock and sold out</a>
      </div>
      {rows.length ? (
        <div className="mt-6 overflow-hidden rounded-card border border-line bg-card">
          {rows.map((row) => {
            const product = ownedProducts.find((item) => item.id === row.productId);
            return (
              <article key={row.id} className="grid gap-4 border-b border-line p-5 last:border-b-0 sm:grid-cols-[1fr_180px_140px] sm:items-center">
                <div><p className="font-semibold">{product?.name}</p><p className="mt-1 text-sm text-ink-soft">{row.color} / {row.size}</p><p className="mt-1 text-xs text-ink-soft">{row.sku}</p></div>
                <p className={`text-sm font-semibold ${row.stock <= 3 ? "text-bloom-deep" : "text-ink-soft"}`}>{row.stock === 0 ? "Sold out" : `${row.stock} in stock`}</p>
                <StockEditForm variantId={row.id} stock={row.stock} />
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-card border border-line bg-card p-8 text-center">
          <p className="text-ink-soft">{params.low === "1" ? "No low-stock or sold-out variants." : "Add variants to a product to manage inventory."}</p>
        </div>
      )}
    </div>
  );
}
