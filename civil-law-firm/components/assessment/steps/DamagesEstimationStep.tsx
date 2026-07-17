"use client";

export default function DamagesEstimationStep({ formData, setFormData }: { formData: any; setFormData: any }) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Monetary Exposure Scale</h3>
      <div>
        <label className="block text-xs uppercase tracking-wider text-stone mb-2">Estimated Damages (USD)</label>
        <input
          type="number"
          value={formData.estimatedDamages || 0}
          onChange={(e) => setFormData({ ...formData, estimatedDamages: Number(e.target.value) })}
          placeholder="500000"
          className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none max-w-xs"
        />
      </div>
    </div>
  );
}