import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { sellerProfiles } from "@/db/schema";
import { updateSellerProfile } from "../actions";

export const metadata = { title: "Store settings" };

export default async function SellerSettingsPage() {
  const session = await auth();
  if (!session || session.user.role !== "seller") redirect("/login?as=seller");
  const db = await getDb();
  const [profile] = await db
    .select({ shopName: sellerProfiles.shopName })
    .from(sellerProfiles)
    .where(eq(sellerProfiles.userId, session.user.id))
    .limit(1);

  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-bloom-deep">Shop</p>
      <h1 className="mt-2 font-serif text-5xl">Store settings</h1>
      <form action={updateSellerProfile} className="mt-8 max-w-xl rounded-card border border-line bg-card p-6">
        <label className="grid gap-2 text-sm font-semibold">Shop name
          <input name="shopName" defaultValue={profile?.shopName ?? ""} required minLength={2} maxLength={80} className="min-h-11 rounded-control border border-line bg-surface px-4" />
        </label>
        <button type="submit" className="btn-primary mt-5 min-h-11 rounded-control px-5 font-semibold">Save shop name</button>
      </form>
    </div>
  );
}
