import { z } from "zod";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_BYTES } from "./config";

const isValidCalendarDate = (isoDate: string): boolean => {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

const isValidTimeZone = (tz: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-IN", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format")
  .refine(isValidCalendarDate, "Enter a valid calendar date");

const timezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .default("Asia/Kolkata")
  .refine(isValidTimeZone, "Invalid timezone identifier");

const safeText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

export const practiceAreaSchema = z.enum([
  "contractual",
  "property",
  "tort",
  "corporate",
]);

export const partyEntrySchema = z.object({
  role: z.enum(["client", "opposing", "director", "related_entity", "alias"]),
  fullName: safeText(2, 200, "Party name"),
  organization: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const partyDetailsStepSchema = z.object({
  fullName: safeText(2, 160, "Full name"),
  organization: z.string().trim().max(200).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email address").max(254),
  phone: safeText(7, 32, "Phone number"),
  preferredTimezone: timezoneSchema,
  practiceArea: practiceAreaSchema,
  claimType: safeText(2, 120, "Claim type"),
  matterSummary: safeText(10, 4000, "Matter summary"),
  pecuniaryJurisdictionNote: z.string().trim().max(300).optional().or(z.literal("")),
  territorialJurisdictionNote: z.string().trim().max(300).optional().or(z.literal("")),
});

export const conflictCheckStepSchema = z.object({
  opposingPartyName: safeText(2, 200, "Opposing party name"),
  opposingOrganization: z.string().trim().max(200).optional().or(z.literal("")),
  additionalParties: z.array(partyEntrySchema).max(20).default([]),
  hasPriorRelationship: z.boolean().default(false),
  disclosureNotes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const timelineEventSchema = z.object({
  eventType: z.enum([
    "cause_of_action",
    "discovery",
    "written_acknowledgment",
    "part_payment",
    "notice_sent",
    "next_hearing",
    "court_closure",
    "disability",
    "fraud_or_mistake",
    "other",
  ]),
  eventDate: isoDateString.nullable().optional().or(z.literal("")),
  isDateUncertain: z.boolean().default(false),
  description: safeText(2, 1000, "Event description"),
});

export const timelineStepSchema = z.object({
  events: z
    .array(timelineEventSchema)
    .min(1, "Add at least one key date or mark the cause-of-action date as uncertain")
    .max(30),
  commercialSuitCheck: z.boolean().default(false),
  urgentInterimReliefSought: z.boolean().default(false),
});

// All money values are non-negative integer paise (INR * 100)
const paiseSchema = z
  .number()
  .int("Monetary values must be stored in whole paise")
  .min(0, "Amount cannot be negative")
  .max(10_000_000_000_000, "Amount exceeds supported maximum");

export const damagesStepSchema = z.object({
  principalPaise: paiseSchema,
  interestPaise: paiseSchema,
  consequentialLossPaise: paiseSchema,
  costsPaise: paiseSchema,
  consentIntakeProcessing: z.literal(true, {
    message: "Consent for intake processing is required",
  }),
  consentConflictScreening: z.literal(true, {
    message: "Consent for conflict screening is required",
  }),
  consentDocumentStorage: z.boolean().default(false),
  noAdvocateClientRelationshipAck: z.literal(true, {
    message: "Please acknowledge that submitting this form creates no advocate-client relationship",
  }),
  turnstileToken: z.string().max(4096).optional(),
  websiteHoneypot: z.string().max(200).optional(),
});

export const documentMetaSchema = z.object({
  originalFilename: safeText(1, 255, "Filename").refine(
    (name) =>
      !/[\\/\u0000-\u001f\u007f]/.test(name) &&
      name !== "." &&
      name !== ".." &&
      !name.includes(".."),
    "Filename contains invalid path characters"
  ),
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES, "Maximum file size is 10 MB"),
});

export const fullIntakeSchema = z.object({
  party: partyDetailsStepSchema,
  conflict: conflictCheckStepSchema,
  timeline: timelineStepSchema,
  damages: damagesStepSchema,
  documents: z.array(documentMetaSchema).max(5).default([]),
});

export type FullIntakeInput = z.infer<typeof fullIntakeSchema>;

export const bookingCreateSchema = z.object({
  clientName: safeText(2, 160, "Name"),
  clientEmail: z.string().trim().email("Enter a valid email address").max(254),
  clientTimezone: timezoneSchema,
  matterReference: z.string().trim().max(40).optional().or(z.literal("")),
  slotStartUtc: z.string().datetime({ offset: true, message: "Invalid UTC slot timestamp" }),
  slotEndUtc: z.string().datetime({ offset: true, message: "Invalid UTC slot timestamp" }),
  consentScheduling: z.literal(true, {
    message: "Consent is required to reserve a consultation slot",
  }),
  turnstileToken: z.string().max(4096).optional(),
  websiteHoneypot: z.string().max(200).optional(),
});

export const bookingActionSchema = z
  .object({
    bookingId: z.string().min(1).max(100),
    action: z.enum(["confirm_after_conflict", "reschedule", "cancel"]),
    newSlotStartUtc: z.string().datetime({ offset: true }).optional(),
    newSlotEndUtc: z.string().datetime({ offset: true }).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.action === "reschedule") {
      if (!val.newSlotStartUtc || !val.newSlotEndUtc) {
        ctx.addIssue({
          code: "custom",
          message: "New slot start and end times are required to reschedule.",
        });
      } else if (Date.parse(val.newSlotEndUtc) <= Date.parse(val.newSlotStartUtc)) {
        ctx.addIssue({
          code: "custom",
          message: "Rescheduled slot end time must be after start time.",
        });
      }
    }
  });

export const conflictDecisionSchema = z.object({
  matterId: z.string().min(1).max(100),
  decision: z.enum(["cleared", "blocked"]),
  notes: safeText(10, 1000, "Decision notes"),
});

export const limitationOverrideSchema = z.object({
  matterId: z.string().min(1).max(100),
  overrideDate: isoDateString,
  reason: safeText(10, 1000, "Override reason"),
});

export const matterUpdateSchema = z.object({
  matterId: z.string().min(1).max(100),
  status: z
    .enum([
      "intake",
      "conflict_review",
      "under_review",
      "assigned",
      "mediation_pending",
      "filed",
      "closed",
    ])
    .optional(),
  assignedTo: z
    .string()
    .trim()
    .max(100)
    .refine((v) => !/[\u0000-\u001f\u007f]/.test(v), "Invalid assignee identifier")
    .nullable()
    .optional(),
  internalNotes: z.string().trim().max(4000).optional(),
  mediationStatus: z
    .enum([
      "not_applicable",
      "required_pending",
      "in_progress",
      "non_starter",
      "settled",
      "exempt_urgent_relief",
    ])
    .optional(),
});

export const grievanceRequestSchema = z.object({
  requestType: z.enum(["access", "correction", "erasure", "grievance"]),
  requesterEmail: z.string().trim().email("Enter a valid email address").max(254),
  details: safeText(10, 2000, "Request details"),
  turnstileToken: z.string().max(4096).optional(),
  websiteHoneypot: z.string().max(200).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});
