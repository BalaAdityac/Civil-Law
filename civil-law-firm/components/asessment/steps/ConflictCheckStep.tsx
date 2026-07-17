"use client";

export default function ConflictCheckStep({ formData }: { formData: any }) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Adverse Conflict Screening</h3>
      <p className="text-sm text-stone leading-relaxed">
        Automated validation systems are cross-referencing <span className="text-chalk font-semibold">{formData.opposingParty || "the opposing party"}</span> against historical active firm representation registries.
      </p>
      <div className="border border-border-hairline bg-surface/50 p-4 text-xs text-stone">
        Status: Ready for processing validation matrix.
      </div>
    </div>
  );
}