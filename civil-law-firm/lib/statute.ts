import type { FilingPriority } from "./types";

export function getStatuteDrift(
  incidentDateISO: string,
  statuteLimitYears: number
): { expiryDate: Date; daysRemaining: number; priority: FilingPriority } {
  const incident = new Date(incidentDateISO);
  const expiry = new Date(incident);
  expiry.setFullYear(expiry.getFullYear() + statuteLimitYears);

  const daysRemaining = Math.ceil(
    (expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  let priority: FilingPriority = "standard";
  if (daysRemaining <= 90) priority = "critical";
  else if (daysRemaining <= 365) priority = "elevated";

  return { expiryDate: expiry, daysRemaining, priority };
}

/**
 * Dashboard prioritization: takes the earlier of statute expiry
 * or an upcoming court date, since either can force urgency.
 */
export function getFilingUrgency(
  incidentDateISO: string,
  statuteLimitYears: number,
  courtDateISO?: string
): { daysRemaining: number; priority: FilingPriority; driver: "statute" | "court-date" } {
  const statute = getStatuteDrift(incidentDateISO, statuteLimitYears);

  if (!courtDateISO) {
    return { daysRemaining: statute.daysRemaining, priority: statute.priority, driver: "statute" };
  }

  const courtDaysRemaining = Math.ceil(
    (new Date(courtDateISO).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  if (courtDaysRemaining < statute.daysRemaining) {
    let priority: FilingPriority = "standard";
    if (courtDaysRemaining <= 30) priority = "critical";
    else if (courtDaysRemaining <= 90) priority = "elevated";
    return { daysRemaining: courtDaysRemaining, priority, driver: "court-date" };
  }

  return { daysRemaining: statute.daysRemaining, priority: statute.priority, driver: "statute" };
}