import { redirect } from "next/navigation";
import { auth } from "../../auth";
import SellerPortalShell from "@/components/seller/SellerPortalShell";
import { getDb } from "../../../../back-end/src/db";
import { sellerProfiles } from "../../../../back-end/src/db/schema";
import { eq } from "drizzle-orm";

export const instant = false;

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session || session.user.role !== "seller") redirect("/login?as=seller");
  const db = await getDb();
  const [profile] = await db
    .select({ shopName: sellerProfiles.shopName })
    .from(sellerProfiles)
    .where(eq(sellerProfiles.userId, session.user.id))
    .limit(1);
  return (
    <SellerPortalShell
      shopName={profile?.shopName ?? "Your shop"}
      email={session.user.email ?? ""}
      nav={[
        { href: "/seller", label: "Overview" },
        { href: "/seller/products", label: "Products" },
        { href: "/seller/inventory", label: "Inventory" },
        { href: "/seller/settings", label: "Store settings" },
      ]}
      signOutTo="/login?as=seller"
    >
      {children}
    </SellerPortalShell>
  );
}
