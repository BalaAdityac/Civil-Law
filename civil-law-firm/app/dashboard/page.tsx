import FilingsTable from "@/components/admin/FilingsTable";

export default function AdminDashboardPage() {
  return (
    <section className="bg-ink py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">
          Internal — Admin Access Only
        </p>
        <h1 className="mt-3 font-serif text-4xl text-chalk sm:text-5xl">
          Filings Dashboard
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone">
          Prioritization is calculated live from statute-of-limitations
          drift and upcoming court dates — whichever creates the tighter
          window.
        </p>

        <div className="mt-12">
          <FilingsTable />
        </div>
      </div>
    </section>
  );
}   