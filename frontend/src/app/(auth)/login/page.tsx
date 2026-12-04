import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import Snackbar from "@/components/auth/Snackbar";

export const metadata = { title: "Sign in" };
export const instant = false;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ as?: string; callbackUrl?: string; registered?: string }> }) {
  const { as, callbackUrl, registered } = await searchParams;
  const portal = as === "seller" ? "seller" : "consumer";
  return (
    <>
      <AuthShell>
        {registered && (
          <p role="status" className="auth-registered">
            Thanks! You can sign in now. If you registered before, use your original password.
          </p>
        )}
        <LoginForm portal={portal} callbackUrl={callbackUrl} />
      </AuthShell>
      <Snackbar />
    </>
  );
}
