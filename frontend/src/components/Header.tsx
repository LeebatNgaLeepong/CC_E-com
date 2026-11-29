import { Suspense } from "react";
import { auth } from "@/auth";
import HeaderClient from "./HeaderClient";

export type HeaderAccount = {
  role: "customer" | "seller" | "admin";
  name: string | null;
  email: string | null;
} | null;

async function HeaderWithAccount() {
  const session = await auth();
  const account: HeaderAccount = session?.user
    ? {
        role: session.user.role,
        name: session.user.name?.trim() || null,
        email: session.user.email?.trim() || null,
      }
    : null;

  return <HeaderClient account={account} />;
}

export default function Header() {
  return (
    <Suspense fallback={<HeaderClient account={null} />}>
      <HeaderWithAccount />
    </Suspense>
  );
}
