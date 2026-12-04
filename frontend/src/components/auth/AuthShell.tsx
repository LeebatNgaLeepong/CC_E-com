export default function AuthShell({
  tone = "light",
  showImage = true,
  children,
}: {
  tone?: "light" | "dark";
  showImage?: boolean;
  children: React.ReactNode;
}) {
  const dark = tone === "dark";
  if (dark || !showImage) {
    return (
      <div className="auth-admin-shell">
        <main className="auth-card auth-card-admin">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <aside className="auth-image-panel" aria-hidden="true">
        <div className="auth-image-scrim" />
        <div className="auth-wordmark auth-wordmark-desktop">
          <span>Conscious</span>
          <small>Clothing</small>
        </div>
        <p className="auth-tagline">A quieter kind of everyday</p>
      </aside>
      <main className="auth-form-column">
        <div className="auth-card">
          <div className="auth-wordmark auth-wordmark-mobile">
            <span>Conscious</span>
            <small>Clothing</small>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
