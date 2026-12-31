"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import TurnstileWidget from "@/components/security/TurnstileWidget";
import { submitGrievanceRequest } from "@/app/actions/privacy";
import type { GrievanceType } from "@/lib/types";

export default function GrievanceForm() {
  const [requestType, setRequestType] = useState<GrievanceType>("access");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [details, setDetails] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>(undefined);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await submitGrievanceRequest({
      requestType,
      requesterEmail,
      details,
      turnstileToken,
      websiteHoneypot,
    });
    setBusy(false);
    if (!res.ok) {
      setMessage(res.error ?? "Could not submit request.");
      setTurnstileResetKey((k) => k + 1);
      return;
    }
    setMessage(
      `Request recorded under reference ${res.referenceNumber}. Legal hold obligations are checked before any erasure request is processed.`
    );
    setDetails("");
    setWebsiteHoneypot("");
    setTurnstileResetKey((k) => k + 1);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-hairline bg-surface p-6 sm:p-8">
      <h2 className="font-serif text-2xl text-chalk">Data rights and grievance request</h2>
      <p className="text-sm text-stone">
        Submit requests for access, correction, consent withdrawal, erasure (subject to legal hold duties), or privacy grievances.
      </p>

      {message && (
        <div role="status" className="border border-chalk bg-ink px-4 py-3 text-sm text-chalk">
          {message}
        </div>
      )}

      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHoneypot}
            onChange={(e) => setWebsiteHoneypot(e.target.value)}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs text-chalk">Request type</span>
          <Select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as GrievanceType)}
          >
            <option value="access">Access personal data</option>
            <option value="correction">Correct inaccurate data</option>
            <option value="erasure">Withdraw consent / erasure</option>
            <option value="grievance">Privacy grievance</option>
          </Select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-chalk">Email address *</span>
          <Input
            type="email"
            required
            value={requesterEmail}
            onChange={(e) => setRequesterEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs text-chalk">Details *</span>
        <textarea
          rows={3}
          required
          minLength={10}
          maxLength={2000}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Specify your matter or booking reference if applicable."
          className="input-base"
        />
      </label>

      <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileResetKey} />

      <Button type="submit" disabled={busy}>
        {busy ? "Submitting..." : "Submit request"}
      </Button>
    </form>
  );
}
