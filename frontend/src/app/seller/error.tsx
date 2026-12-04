"use client";

export default function SellerError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert" className="rounded-card border border-line bg-card p-6">
      <h1 className="font-serif text-3xl">The dashboard could not load</h1>
      <p className="mt-2 text-sm text-ink-soft">Please try loading it again.</p>
      <button type="button" onClick={reset} className="btn-secondary mt-5">Retry</button>
    </section>
  );
}
