import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-2xl px-6 py-28 text-center">
      <p className="font-mono text-xs text-stone">404</p>
      <h1 className="mt-2 font-serif text-4xl text-chalk">Page not found</h1>
      <p className="mt-4 text-sm text-stone">
        The requested page does not exist or may have moved.
      </p>
      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex items-center justify-center bg-cta px-6 py-3 text-sm font-medium text-ink"
        >
          Return home
        </Link>
      </div>
    </section>
  );
}
