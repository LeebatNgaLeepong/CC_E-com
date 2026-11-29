import { auth } from "./auth";
import { env } from "../../back-end/src/lib/env";

type Role = "customer" | "seller" | "admin";

export function isAdminSessionExpired(loginAt: number) {
  const maxMs = env.ADMIN_SESSION_HOURS * 60 * 60 * 1000;
  return !Number.isFinite(loginAt) || Date.now() - loginAt > maxMs;
}

export async function requireRole(role: Role) {
  const session = await auth();
  if (!session || session.user.role !== role) throw new Error("Forbidden");
  return session.user;
}

export async function requireAdmin() {
  const user = await requireRole("admin");
  if (isAdminSessionExpired(user.loginAt)) throw new Error("Session expired");
  return user;
}

export async function requireActiveSeller() {
  const user = await requireRole("seller");
  const db = await import("../../back-end/src/db").then((module) => module.getDb());
  const { users } = await import("../../back-end/src/db/schema");
  const { eq } = await import("drizzle-orm");
  const [row] = await db.select({ status: users.status }).from(users).where(eq(users.id, user.id)).limit(1);
  if (!row || row.status !== "active") throw new Error("Forbidden");
  return user;
}
