import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ArchPlaceholder from "./ArchPlaceholder";
import HeroWheel from "./HeroWheel";
import { getHeroItems } from "@/lib/hero";

export default async function Hero() {
  const items = await getHeroItems();

  return (
    <section className="hero-bg relative overflow-hidden px-6 pb-16 pt-28 text-ink md:pb-24 md:pt-36">
      <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-2 lg:gap-12">
        <div className="text-center lg:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.25em]">
            A quieter kind of everyday
          </p>

          <h1 className="mt-4 text-balance font-serif text-5xl leading-[0.98] tracking-[-0.03em] md:text-7xl">
            Made for the life you live.
          </h1>

          <Link
            href="/shop"
            className="btn-primary mt-8 inline-flex min-h-14 items-center gap-3 rounded-full px-8 text-lg font-semibold"
          >
            Shop the collection <ArrowRight size={20} aria-hidden />
          </Link>
        </div>

        <div className="mx-auto w-full max-w-[540px]">
          {items.length >= 3 ? (
            <HeroWheel items={items} />
          ) : (
            <ArchPlaceholder tone="rose" className="mx-auto aspect-[4/5] w-full max-w-[420px] rounded-t-[999px] rounded-b-[28px] overflow-hidden" />
          )}
        </div>
      </div>
    </section>
  );
}
