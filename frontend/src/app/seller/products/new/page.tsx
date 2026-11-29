import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { collections, users } from "@/db/schema";
import { createProduct } from "../actions";

export default async function NewSellerProductPage() {
  const session = await auth();
  if (!session || session.user.role !== "seller") redirect("/login?as=seller");
  const db = await getDb();
  const [user] = await db.select({ status: users.status }).from(users).where(eq(users.id, session.user.id)).limit(1);
  if (!user || user.status !== "active") redirect("/login?as=seller");
  const rows = await db.select().from(collections).orderBy(collections.name);
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-bloom-deep">Draft</p>
      <h1 className="mt-2 font-serif text-5xl">New product</h1>
      <form action={createProduct} className="mt-8 grid gap-5 rounded-card border border-line bg-card p-6">
        <label className="grid gap-2 text-sm font-semibold">Name<input name="name" required minLength={2} maxLength={80} className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
        <label className="grid gap-2 text-sm font-semibold">Collection<select name="collectionId" required className="min-h-11 rounded-control border border-line bg-surface px-4"><option value="">Choose a collection</option>{rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <label className="grid gap-2 text-sm font-semibold">Fit<input name="fit" maxLength={40} className="min-h-11 rounded-control border border-line bg-surface px-4" /></label>
        <label className="grid gap-2 text-sm font-semibold">Description<textarea name="description" maxLength={2000} rows={5} className="rounded-control border border-line bg-surface px-4 py-3" /></label>
        <label className="grid gap-2 text-sm font-semibold">Placeholder color<select name="tone" className="min-h-11 rounded-control border border-line bg-surface px-4"><option value="rose">Rose</option><option value="blush">Blush</option><option value="sage">Sage</option></select></label>
        <button className="btn-primary justify-self-start" type="submit">Create draft</button>
      </form>
    </div>
  );
}
