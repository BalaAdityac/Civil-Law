export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-24 lg:px-10" role="status" aria-live="polite">
      <div className="h-6 w-48 bg-surface" />
      <div className="mt-4 h-10 w-80 bg-surface" />
      <div className="mt-10 h-64 w-full border border-hairline bg-surface" />
      <span className="sr-only">Loading content...</span>
    </div>
  );
}
