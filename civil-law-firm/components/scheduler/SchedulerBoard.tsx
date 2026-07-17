"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarCheck, ShieldCheck } from "lucide-react";
import DatePicker from "./DatePicker";
import SlotGrid from "./SlotGrid";
import { generateMockSchedule, formatDayLabel } from "@/lib/scheduler";
import type { TimeSlot } from "@/lib/scheduler";

export default function SchedulerBoard() {
  const days = useMemo(() => generateMockSchedule(14), []);
  const firstAvailable = days.find((d) => d.slots.some((s) => s.available));

  const [selectedDate, setSelectedDate] = useState(
    firstAvailable?.date ?? days[0]?.date ?? ""
  );
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [contactEmail, setContactEmail] = useState("");

  const activeDay = days.find((d) => d.date === selectedDate);

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setSelectedSlot(null);
  };

  const handleConfirm = () => {
    if (!selectedSlot || !contactEmail) return;
    // Wire to booking API / mock persistence layer here.
    console.log("Consultation booked:", { date: selectedDate, slot: selectedSlot, contactEmail });
    setConfirmed(true);
  };

  if (confirmed && selectedSlot) {
    const label = formatDayLabel(selectedDate);
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="flex flex-col items-center gap-4 rounded-sm border border-border-hairline bg-surface px-8 py-20 text-center"
      >
        <CalendarCheck className="h-10 w-10 text-chalk" strokeWidth={1.25} />
        <h2 className="font-serif text-2xl text-chalk">
          Consultation Confirmed
        </h2>
        <p className="max-w-sm text-sm leading-relaxed text-stone">
          {label.weekday}, {label.month} {label.day} at {selectedSlot.time}.
          A secure calendar invite has been sent to {contactEmail}.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="rounded-sm border border-border-hairline bg-surface p-6 sm:p-10">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-stone">
        <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
        Encrypted Booking — No Payment Required to Reserve
      </div>

      <div className="mt-8">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-stone">
          Select Date
        </p>
        <DatePicker days={days} selectedDate={selectedDate} onSelect={handleSelectDate} />
      </div>

      <div className="mt-10 border-t border-border-hairline pt-8">
        <p className="mb-4 text-xs font-medium uppercase tracking-wider text-stone">
          Available Times
        </p>
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDate}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <SlotGrid
              slots={activeDay?.slots ?? []}
              selectedSlotId={selectedSlot?.id ?? null}
              onSelect={setSelectedSlot}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {selectedSlot && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="mt-10 flex flex-col gap-4 border-t border-border-hairline pt-8 sm:flex-row sm:items-end sm:justify-between">
              <label className="block flex-1">
                <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-stone">
                  Confirmation Email
                </span>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full bg-ink border border-border-hairline px-4 py-3 text-sm text-chalk focus:outline-none focus:border-stone rounded-none sm:max-w-sm"
                />
              </label>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!contactEmail}
                className="rounded-sm bg-cta px-8 py-3.5 text-sm font-semibold text-ink transition-all duration-700 ease-out hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-30"
              >
                Confirm Consultation
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}