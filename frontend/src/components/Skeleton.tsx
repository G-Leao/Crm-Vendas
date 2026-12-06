export function ListSkeleton({ n = 3 }: { n?: number }) {
  return (
    <div className="space-y-3" aria-label="Carregando" role="status">
      {Array.from({ length: n }, (_, index) => (
        <div key={index} className="card animate-pulse space-y-3">
          <div className="h-4 w-1/3 rounded bg-navy" />
          <div className="h-6 w-1/2 rounded bg-navy" />
          <div className="h-2 w-full rounded-full bg-navy" />
        </div>
      ))}
    </div>
  );
}
