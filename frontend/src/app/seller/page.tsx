import { Suspense } from "react";
import Link from "next/link";
import { and, asc, desc, eq, isNull, inArray } from "drizzle-orm";
import { auth } from "../../auth";
import { redirect } from "next/navigation";
import { getDb } from "../../../../back-end/src/db";
import { productImages, products, sellerProfiles, users, variants } from "../../../../back-end/src/db/schema";
import StockEditForm from "@/components/seller/StockEditForm";

export const metadata = { title: "Seller dashboard" };
export const instant = false;

export default function SellerPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading seller dashboard…</p>}>
      <SellerContent />
    </Suspense>
  );
}

async function SellerContent() {
  const session = await auth();
  if (!session || session.user.role !== "seller") redirect("/login?as=seller");

  const db = await getDb();
  const userId = session.user.id;
  const [user] = await db.select({ name: users.name }).from(users).where(eq(users.id, userId)).limit(1);
  const [profile] = await db.select().from(sellerProfiles).where(eq(sellerProfiles.userId, userId)).limit(1);
  const ownedProducts = await db
    .select({ id: products.id, name: products.name, slug: products.slug, status: products.status, description: products.description, updatedAt: products.updatedAt })
    .from(products)
    .where(eq(products.sellerId, userId))
    .orderBy(desc(products.updatedAt), asc(products.name));
  const ownedIds = ownedProducts.map((row) => row.id);
  const ownedVariants = ownedIds.length
    ? await db.select({ id: variants.id, productId: variants.productId, stock: variants.stock, size: variants.size, color: variants.color }).from(variants).where(and(inArray(variants.productId, ownedIds), isNull(variants.archivedAt)))
    : [];
  const images = ownedIds.length
    ? await db.select({ productId: productImages.productId, url: productImages.url, storageKey: productImages.storageKey, alt: productImages.alt }).from(productImages).where(inArray(productImages.productId, ownedIds)).orderBy(asc(productImages.position))
    : [];
  const published = ownedProducts.filter((row) => row.status === "published").length;
  const drafts = ownedProducts.filter((row) => row.status === "draft").length;
  const lowStockVariants = ownedVariants.filter((row) => row.stock > 0 && row.stock <= 3);
  const soldOutVariants = ownedVariants.filter((row) => row.stock === 0);
  const soldOutProducts = new Set(soldOutVariants.map((row) => row.productId));
  const lowStockProducts = new Set([...lowStockVariants, ...soldOutVariants].map((row) => row.productId));
  const productsWithoutImages = ownedProducts.filter((row) => !images.some((image) => image.productId === row.id));
  const draftsReady = ownedProducts.filter((row) => row.status === "draft");
  const hour = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", hour12: false }).format(new Date());
  const hourNumber = Number(hour);
  const greeting = hourNumber < 12 ? "Good morning" : hourNumber < 18 ? "Good afternoon" : "Good evening";
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  const nextSteps: Array<{ title: string; action: string; href: string }> = [];
  const attentionProduct = ownedProducts.find((row) => soldOutProducts.has(row.id)) ?? ownedProducts.find((row) => lowStockProducts.has(row.id));
  if (attentionProduct) nextSteps.push({ title: `Restock ${attentionProduct.name}`, action: "Restock", href: `/seller/products/${attentionProduct.id}` });
  if (nextSteps.length < 3 && draftsReady.length) nextSteps.push({ title: `${draftsReady.length} draft${draftsReady.length === 1 ? "" : "s"} ready to publish`, action: "Publish", href: `/seller/products/${draftsReady[0].id}` });
  if (nextSteps.length < 3 && productsWithoutImages.length) nextSteps.push({ title: `${productsWithoutImages.length} product${productsWithoutImages.length === 1 ? "" : "s"} has no images`, action: "Add images", href: `/seller/products/${productsWithoutImages[0].id}` });

  return (
    <main id="seller-main" className="grid gap-6">
      {ownedProducts.length === 0 ? (
        <section className="rounded-card border border-line bg-card p-6 sm:p-8" aria-labelledby="setup-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-bloom-deep">Getting started</p>
              <h1 id="setup-heading" className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">Set up your shop</h1>
            </div>
            <span className="text-sm text-ink-soft">1 of 4 complete</span>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-surface" aria-label="Setup progress: 25 percent"><div className="h-full w-1/4 rounded-full bg-sage" /></div>
          <ol className="mt-6 grid gap-3">
            <li><Link className="flex min-h-14 items-center justify-between rounded-control border border-line px-4" href="/seller/settings"><span>Complete your shop profile</span><span aria-hidden>→</span></Link></li>
            <li><Link className="flex min-h-14 items-center justify-between rounded-control border border-line px-4" href="/seller/products/new"><span>Add your first product</span><span aria-hidden>→</span></Link></li>
            <li><Link className="flex min-h-14 items-center justify-between rounded-control border border-line px-4" href="/seller/products"><span>Add images and alt text</span><span aria-hidden>→</span></Link></li>
            <li><Link className="flex min-h-14 items-center justify-between rounded-control border border-line px-4" href="/seller/products"><span>Publish your product</span><span aria-hidden>→</span></Link></li>
          </ol>
        </section>
      ) : (
        <>
          <header className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm text-ink-soft">{profile?.shopName ?? "Your shop"}</p>
              <h1 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">{greeting}, {firstName}</h1>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link className="btn-primary flex min-h-11 items-center rounded-control px-5 font-semibold" href="/seller/products/new">Add product</Link>
              <Link className="btn-secondary" href="/seller/inventory">Update stock</Link>
            </div>
          </header>

          <section aria-labelledby="next-heading">
            <h2 id="next-heading" className="font-serif text-2xl">Next steps</h2>
            {nextSteps.length ? (
              <ul className="mt-3 divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
                {nextSteps.map((step) => (
                  <li key={step.title} className="flex min-h-[72px] items-center justify-between gap-4 px-5 py-3">
                    <span className="text-sm font-medium">{step.title}</span>
                    <Link className="btn-secondary shrink-0" href={step.href}>{step.action}</Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 rounded-card border border-line bg-card p-5">You&apos;re all caught up</p>}
          </section>

          <section aria-label="Product summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Published", published],
              ["Drafts", drafts],
              ["Low stock", lowStockVariants.length],
              ["Sold out", soldOutVariants.length],
            ].map(([label, value]) => (
              <article key={String(label)} className="rounded-card border border-line bg-card p-6">
                <p className="text-sm text-ink-soft">{label}</p>
                <p className="mt-2 text-4xl font-semibold tabular-nums tracking-tight">{value}</p>
              </article>
            ))}
          </section>

          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <section className="rounded-card border border-line bg-card p-6" aria-labelledby="health-heading">
              <h2 id="health-heading" className="font-serif text-2xl">Store health</h2>
              {lowStockVariants.length || soldOutVariants.length ? (
                <ul className="mt-4 divide-y divide-line">
                  {[...lowStockVariants, ...soldOutVariants].slice(0, 5).map((variant) => {
                    const product = ownedProducts.find((row) => row.id === variant.productId);
                    return (
                      <li key={variant.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_120px] sm:items-center">
                        <div><p className="font-medium">{product?.name}</p><p className="mt-1 text-sm text-ink-soft">{variant.color} / {variant.size} · {variant.stock === 0 ? "Sold out" : `${variant.stock} left`}</p></div>
                        <StockEditForm variantId={variant.id} stock={variant.stock} compact />
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="mt-4 text-sm text-ink-soft">No low-stock or sold-out variants.</p>}
              <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4" href="/seller/inventory">See inventory</Link>
            </section>

            <section className="rounded-card border border-line bg-card p-6" aria-labelledby="recent-heading">
              <h2 id="recent-heading" className="font-serif text-2xl">Recent products</h2>
              {ownedProducts.length ? (
                <ul className="mt-4 divide-y divide-line">
                  {ownedProducts.slice(0, 5).map((product) => {
                    const image = images.find((row) => row.productId === product.id);
                    return (
                      <li key={product.id}>
                        <Link className="grid min-h-[72px] grid-cols-[48px_1fr_auto] items-center gap-3 py-3" href={`/seller/products/${product.id}`}>
                          <div className="h-12 w-12 overflow-hidden rounded-control bg-surface">{image ? <img src={image.storageKey ? `/media/${image.storageKey}` : image.url} alt={image.alt} className="h-full w-full object-cover" /> : null}</div>
                          <span className="font-medium">{product.name}</span>
                          <span className="text-xs font-semibold capitalize text-ink-soft">{product.status}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="mt-4 text-sm text-ink-soft">Your products will appear here.</p>}
              <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4" href="/seller/products">View all products</Link>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
