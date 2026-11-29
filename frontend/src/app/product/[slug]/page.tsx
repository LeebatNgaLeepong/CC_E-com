import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import RewardsButton from "@/components/RewardsButton";
import Footer from "@/components/Footer";
import ProductView from "@/components/product/ProductView";
import { getProduct } from "@/lib/catalog";
import { auth } from "@/auth";

export const instant = false;

export const metadata = { title: "Product" };

export default function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-[1280px] px-6 py-40 text-ink-soft">Loading product…</main>}>
      <ProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductContent({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> }) {
  await io();
  const { slug } = await params;
  const preview = (await searchParams).preview === "1";
  let allowUnpublished = false;
  if (preview) {
    const session = await auth();
    allowUnpublished = Boolean(session && (session.user.role === "admin" || session.user.role === "seller"));
  }
  const product = await getProduct(slug, allowUnpublished);
  if (!product) notFound();
  if (preview) {
    const session = await auth();
    if (!session) notFound();
    if (session.user.role === "seller" && product.sellerId !== session.user.id) notFound();
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1280px] px-6 pb-28 pt-40 md:px-12">
        <ProductView
          name={product.name}
          fit={product.fit}
          description={product.description}
          images={product.images}
          variants={product.variants.map((variant) => ({
            id: variant.id,
            size: variant.size,
            color: variant.color,
            priceCents: variant.priceCents,
            stock: variant.stock,
          }))}
        />
      </main>
      <RewardsButton />
      <Footer />
    </>
  );
}
