"use client";

export default function DisputeTimelineStep({ formData, setFormData }: { formData: any; setFormData: any }) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Statute Timeline Valuation</h3>
      <div>
        <label className="block text-xs uppercase tracking-wider text-stone mb-2">Actionable Breach / Incident Date</label>
        <input
          type="date"
          value={formData.createdAt || ""}
          onChange={(e) => setFormData({ ...formData, createdAt: e.target.value })}
          className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none max-w-xs"
        />
      </div>
    </div>
  );
}