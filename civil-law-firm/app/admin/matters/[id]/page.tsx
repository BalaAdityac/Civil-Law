import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth";
import { appendAuditLog, getMatterForUser } from "@/lib/store";
import { formatPaiseToINR, totalDamagesPaise } from "@/lib/types";
import PriorityBadge from "@/components/admin/PriorityBadge";
import MatterDetailActions from "@/components/admin/MatterDetailActions";

export const dynamic = "force-dynamic";

export default async function MatterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user || !user.mfaVerified) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const matter = await getMatterForUser(user, id);
  if (!matter) {
    notFound();
  }

  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "view",
    resourceType: "matter",
    resourceId: matter.referenceNumber,
    metadata: {},
  });

  return (
    <section className="mx-auto max-w-6xl px-6 py-12 lg:px-10">
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 text-xs text-stone hover:text-chalk"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        Back to filings dashboard
      </Link>

      <div className="mt-6 flex flex-col justify-between gap-4 border-b border-hairline pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-stone">{matter.referenceNumber}</p>
          <h1 className="mt-1 font-serif text-3xl text-chalk sm:text-4xl">
            {matter.clientName}
          </h1>
          <p className="mt-2 text-sm text-stone">
            {matter.claimType} ({matter.practiceArea})
          </p>
        </div>
        <PriorityBadge priority={matter.priority} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="border border-hairline bg-surface p-6">
            <h2 className="font-serif text-xl text-chalk">Matter overview</h2>
            <p className="mt-3 text-sm leading-relaxed text-stone">{matter.matterSummary}</p>

            <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-hairline pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-stone">Limitation basis</dt>
                <dd className="mt-1 text-chalk">{matter.limitationBasis}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone">Computed / override date</dt>
                <dd className="mt-1 font-mono text-chalk">
                  {matter.computedLimitationDate ?? "Manual review required"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone">Commercial Courts Act s. 12A</dt>
                <dd className="mt-1 text-chalk capitalize">
                  {matter.mediationStatus.replace(/_/g, " ")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone">Conflict screening</dt>
                <dd className="mt-1 text-chalk capitalize">
                  {matter.conflictStatus.replace(/_/g, " ")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="border border-hairline bg-surface p-6">
            <h2 className="font-serif text-xl text-chalk">Damages breakdown (integer paise)</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-stone">Principal</dt>
                <dd className="mt-1 font-mono text-chalk">{formatPaiseToINR(matter.damages.principalPaise)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone">Interest</dt>
                <dd className="mt-1 font-mono text-chalk">{formatPaiseToINR(matter.damages.interestPaise)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone">Consequential</dt>
                <dd className="mt-1 font-mono text-chalk">{formatPaiseToINR(matter.damages.consequentialLossPaise)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone">Costs</dt>
                <dd className="mt-1 font-mono text-chalk">{formatPaiseToINR(matter.damages.costsPaise)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-center justify-between border-t border-hairline pt-4">
              <span className="text-xs text-stone">Total exposure</span>
              <span className="font-mono text-base text-chalk">
                {formatPaiseToINR(totalDamagesPaise(matter.damages))}
              </span>
            </div>
          </div>

          <div className="border border-hairline bg-surface p-6">
            <h2 className="font-serif text-xl text-chalk">Parties and conflict matches</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {matter.parties.map((p) => (
                <li key={p.id} className="flex justify-between border-b border-hairline pb-2">
                  <span className="text-chalk">{p.fullName}</span>
                  <span className="text-xs capitalize text-stone">{p.role.replace("_", " ")}</span>
                </li>
              ))}
            </ul>
            {matter.conflictCheck && matter.conflictCheck.matches.length > 0 && (
              <div className="mt-5 border border-chalk bg-ink p-4">
                <p className="text-xs font-medium text-chalk">
                  Potential matches ({matter.conflictCheck.riskScore} risk)
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-stone">
                  {matter.conflictCheck.matches.map((match, idx) => (
                    <li key={idx}>
                      {match.inputName} matched {match.matchedName} ({match.matchedMatterRef},{" "}
                      {Math.round(match.similarityScore * 100)}% — {match.matchReason})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="border border-hairline bg-surface p-6">
            <h2 className="font-serif text-xl text-chalk">Timeline events</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {matter.timelineEvents.map((ev) => (
                <li key={ev.id} className="border-b border-hairline pb-3 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium capitalize text-chalk">
                      {ev.eventType.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono text-xs text-stone">
                      {ev.isDateUncertain || !ev.eventDate ? "Uncertain" : ev.eventDate}
                    </span>
                  </div>
                  <p className="mt-1 text-stone">{ev.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5">
          <MatterDetailActions matter={matter} role={user.role} />
        </div>
      </div>
    </section>
  );
}
