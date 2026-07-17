"use client";

interface PartyDetailsProps {
  data: any;
  onChange: (party: any) => void;
}

export default function PartyDetailsStep({ data, onChange }: PartyDetailsProps) {
  return (
    <div className="space-y-6">
      <h3 className="font-serif text-xl text-chalk">Litigation Parties</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs uppercase tracking-wider text-stone mb-2">
            Primary Plaintiff / Client
          </label>
          <input
            type="text"
            value={data?.fullName || ""}
            onChange={(e) =>
              onChange({
                ...data,
                fullName: e.target.value,
              })
            }
            placeholder="Legal Entity or Individual Name"
            className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none"
          />
        </div>
      </div>
    </div>
  );
}