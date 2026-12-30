import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { PRACTICE_AREAS_META } from "@/lib/config";

export function generateStaticParams() {
  return PRACTICE_AREAS_META.map((area) => ({ slug: area.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = PRACTICE_AREAS_META.find((a) => a.slug === slug);
  if (!area) return { title: "Practice Area" };
  return {
    title: area.title,
    description: area.summary,
  };
}

export default async function PracticeAreaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const area = PRACTICE_AREAS_META.find((a) => a.slug === slug);
  if (!area) notFound();

  return (
    <section className="bg-ink py-16 lg:py-24">
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        <Link
          href="/#practice-areas"
          className="inline-flex items-center gap-2 text-xs text-stone hover:text-chalk"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          All practice areas
        </Link>

        <h1 className="mt-6 font-serif text-4xl text-chalk sm:text-5xl">
          {area.title}
        </h1>
        <p className="mt-5 text-base leading-relaxed text-stone">{area.summary}</p>

        <div className="mt-10 border border-hairline bg-surface p-8">
          <h2 className="font-serif text-2xl text-chalk">Scope of matters</h2>
          <ul className="mt-5 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-stone">
            {area.scope.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-6 border-t border-hairline pt-4 text-xs text-stone">
            {area.statutoryNote}
          </p>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/assessment"
            className="inline-flex items-center justify-center bg-cta px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-chalk/90"
          >
            Submit factual assessment
          </Link>
          <Link
            href="/schedule"
            className="inline-flex items-center justify-center border border-hairline px-6 py-3 text-sm font-medium text-chalk transition-colors hover:border-chalk"
          >
            View consultation slots
          </Link>
        </div>
      </div>
    </section>
  );
}
