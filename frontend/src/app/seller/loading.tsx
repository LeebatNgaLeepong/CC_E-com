export default function SellerLoading() {
  return (
    <div aria-label="Loading seller dashboard" aria-busy="true" className="grid gap-6">
      <div className="h-14 w-80 max-w-full animate-pulse rounded-control bg-surface" />
      <div className="h-24 animate-pulse rounded-card border border-line bg-card" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded-card border border-line bg-card" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-card border border-line bg-card" />
        <div className="h-64 animate-pulse rounded-card border border-line bg-card" />
      </div>
    </div>
  );
}
