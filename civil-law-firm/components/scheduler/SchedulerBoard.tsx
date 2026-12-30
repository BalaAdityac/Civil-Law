"use client";

import { useState } from "react";
import { CalendarCheck, ShieldCheck } from "lucide-react";
import DatePicker from "./DatePicker";
import SlotGrid from "./SlotGrid";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import TurnstileWidget from "@/components/security/TurnstileWidget";
import { formatDateTimeInTimezone, type DaySchedule, type TimeSlot } from "@/lib/scheduler";
import { createBookingAction, getAvailableScheduleAction } from "@/app/actions/booking";

const TIMEZONE_OPTIONS = [
  { value: "Asia/Kolkata", label: "IST (Asia/Kolkata)" },
  { value: "UTC", label: "UTC" },
  { value: "Europe/London", label: "London (Europe/London)" },
  { value: "America/New_York", label: "New York (America/New_York)" },
  { value: "Asia/Singapore", label: "Singapore (Asia/Singapore)" },
];

export default function SchedulerBoard({ initialDays }: { initialDays: DaySchedule[] }) {
  const [days, setDays] = useState<DaySchedule[]>(initialDays);
  const firstAvailable = days.find((d) => d.slots.some((s) => s.available));
  const [selectedDate, setSelectedDate] = useState(
    firstAvailable?.date ?? days[0]?.date ?? ""
  );
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [timeZone, setTimeZone] = useState("Asia/Kolkata");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [matterReference, setMatterReference] = useState("");
  const [consentScheduling, setConsentScheduling] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>(undefined);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceNumber: string;
    slotStartUtc: string;
  } | null>(null);

  const activeDay = days.find((d) => d.date === selectedDate);

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setError(null);
    setSubmitting(true);

    const res = await createBookingAction({
      clientName,
      clientEmail,
      clientTimezone: timeZone,
      matterReference: matterReference || undefined,
      slotStartUtc: selectedSlot.startUtc,
      slotEndUtc: selectedSlot.endUtc,
      consentScheduling,
      turnstileToken,
      websiteHoneypot,
    });

    setSubmitting(false);

    if (!res.ok || !res.referenceNumber || !res.slotStartUtc) {
      setError(res.error ?? "Unable to reserve this slot.");
      setTurnstileResetKey((k) => k + 1);
      try {
        const refreshed = await getAvailableScheduleAction(14);
        setDays(refreshed);
      } catch {
        // keep current schedule view
      }
      setSelectedSlot(null);
      return;
    }

    setConfirmation({
      referenceNumber: res.referenceNumber,
      slotStartUtc: res.slotStartUtc,
    });
  };

  if (confirmation) {
    return (
      <div className="border border-hairline bg-surface p-8 text-chalk sm:p-12">
        <div className="flex items-center gap-3">
          <CalendarCheck className="h-7 w-7 text-chalk" strokeWidth={1.5} />
          <h2 className="font-serif text-3xl text-chalk">Slot held pending conflict clearance</h2>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-stone">
          No substantive consultation proceeds until conflict screening is completed and approved manually. This reservation does not create an advocate-client relationship.
        </p>

        <dl className="mt-8 grid grid-cols-1 gap-4 border-y border-hairline py-6 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-stone">Booking reference</dt>
            <dd className="mt-1 font-mono text-base text-chalk">
              {confirmation.referenceNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-stone">Requested time ({timeZone})</dt>
            <dd className="mt-1 text-base text-chalk">
              {formatDateTimeInTimezone(confirmation.slotStartUtc, timeZone)}
            </dd>
          </div>
        </dl>

        <div className="mt-8">
          <Button
            variant="secondary"
            onClick={async () => {
              try {
                const refreshed = await getAvailableScheduleAction(14);
                setDays(refreshed);
              } catch {
                // ignore refresh failure
              }
              setConfirmation(null);
              setSelectedSlot(null);
              setClientName("");
              setClientEmail("");
              setMatterReference("");
              setConsentScheduling(false);
              setTurnstileToken(undefined);
              setWebsiteHoneypot("");
              setError(null);
            }}
          >
            Schedule another slot
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-hairline bg-surface p-6 sm:p-10">
      <div className="flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-stone">
          <ShieldCheck className="h-4 w-4 shrink-0 text-chalk" strokeWidth={1.5} />
          <span>
            Times stored in UTC. Substantive consultations require prior conflict clearance.
          </span>
        </div>

        <label className="flex items-center gap-2 text-xs text-stone">
          <span className="shrink-0">Display zone</span>
          <Select
            aria-label="Display timezone"
            value={timeZone}
            onChange={(e) => setTimeZone(e.target.value)}
            className="w-auto py-1.5 text-xs"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </Select>
        </label>
      </div>

      {error && (
        <div role="alert" className="mt-6 border border-chalk bg-ink px-4 py-3 text-sm text-chalk">
          {error}
        </div>
      )}

      <div className="mt-8">
        <p className="mb-3 text-sm font-medium text-chalk">Select date</p>
        <DatePicker
          days={days}
          selectedDate={selectedDate}
          onSelect={(date) => {
            setSelectedDate(date);
            setSelectedSlot(null);
            setError(null);
          }}
        />
      </div>

      <div className="mt-10 border-t border-hairline pt-8">
        <p className="mb-4 text-sm font-medium text-chalk">
          Available times ({timeZone})
        </p>
        <SlotGrid
          slots={activeDay?.slots ?? []}
          timeZone={timeZone}
          selectedSlotId={selectedSlot?.id ?? null}
          onSelect={(slot) => {
            setSelectedSlot(slot);
            setError(null);
          }}
        />
      </div>

      {selectedSlot && (
        <div className="mt-10 space-y-5 border-t border-hairline pt-8">
          <p className="text-sm text-chalk">
            Selected slot:{" "}
            <span className="font-medium">
              {formatDateTimeInTimezone(selectedSlot.startUtc, timeZone)}
            </span>
          </p>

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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs text-chalk">Full name *</span>
              <Input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Your name"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-chalk">Email address *</span>
              <Input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-stone">Matter reference (optional)</span>
              <Input
                value={matterReference}
                onChange={(e) => setMatterReference(e.target.value)}
                placeholder="CV-2026-XXXXXX"
              />
            </label>
          </div>

          <label className="flex items-start gap-3 text-sm text-chalk">
            <input
              type="checkbox"
              checked={consentScheduling}
              onChange={(e) => setConsentScheduling(e.target.checked)}
              className="mt-1 h-4 w-4 accent-white"
            />
            <span>
              I consent to storing this reservation request and understand that booking a slot does not create an advocate-client relationship before conflict clearance.
            </span>
          </label>

          <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileResetKey} />

          <div>
            <Button
              onClick={handleConfirm}
              disabled={submitting || !clientName || !clientEmail || !consentScheduling}
            >
              {submitting ? "Reserving..." : "Hold consultation slot"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}