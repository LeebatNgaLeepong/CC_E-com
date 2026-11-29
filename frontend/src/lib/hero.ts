import "server-only";
import { listProducts } from "@/lib/catalog";
import { getImagesByProduct } from "@/lib/images";

export type HeroWheelItem = {
  id: string;
  name: string;
  color: string;
  price: number;
  href: string;
  src: string;
  cutoutSrc: string;
  alt: string;
};

export async function getHeroItems(): Promise<HeroWheelItem[]> {
  const products = await listProducts({ sort: "newest" });
  const images = await getImagesByProduct(products.map((product) => product.id));
  const items: HeroWheelItem[] = [];

  for (const product of products) {
    const seen = new Set<string>();
    for (const image of images.get(product.id) ?? []) {
      const color = image.color?.trim() ?? "";
      const key = color.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: `${product.id}:${key || "default"}`,
        name: product.name,
        color,
        price: product.minPrice,
        href: `/product/${product.slug}`,
        src: image.url,
        cutoutSrc: image.cutoutUrl ?? image.url,
        alt: image.alt,
      });
      if (items.length === 8) return items;
    }
  }

  return items;
}
