"use client";

import { useState, useSyncExternalStore } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { FIRM_CONFIG } from "@/lib/config";

const ACK_KEY = "bci-rule-36-disclaimer-ack-v1";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getClientSnapshot(): boolean {
  try {
    return window.localStorage.getItem(ACK_KEY) === "accepted";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  // Suppress dialog during SSR to avoid hydration flash; client reveals if unaccepted.
  return true;
}

/**
 * Bar Council of India Rule 36 entry disclaimer.
 * Visitors must confirm they are seeking factual information unprompted.
 */
export default function BciDisclaimerModal() {
  const acceptedInStorage = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  const [acceptedLocally, setAcceptedLocally] = useState(false);

  const open = !acceptedInStorage && !acceptedLocally;

  const accept = () => {
    try {
      window.localStorage.setItem(ACK_KEY, "accepted");
    } catch {
      // ignore storage failure
    }
    setAcceptedLocally(true);
  };

  return (
    <Modal
      open={open}
      dismissible={false}
      title="Disclaimer (Bar Council of India Rules)"
      description={`As per the rules of the Bar Council of India, advocates are not permitted to solicit work or advertise. By proceeding to view ${FIRM_CONFIG.name}, you confirm that:`}
    >
      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone">
        <li>
          You are seeking factual information about the office of your own accord, and there has been no form of solicitation, invitation, or inducement.
        </li>
        <li>
          The material on this website is informational only and does not constitute legal advice or establish an advocate-client relationship.
        </li>
        <li>
          Submitting details through the Case Assessment Portal or Consultation Scheduler does not create an advocate-client relationship until conflict clearance and formal engagement.
        </li>
      </ul>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button onClick={accept} className="w-full sm:w-auto">
          I agree and proceed
        </Button>
      </div>
    </Modal>
  );
}
