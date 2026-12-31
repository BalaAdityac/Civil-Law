import "server-only";
import crypto from "crypto";
import { isDemoModeAllowed, isSupabaseConfigured } from "./env";
import { createSupabaseAdminClient } from "./supabase/admin";
import { normalizeEntityName, runConflictScreening, type ExistingPartyEntry } from "./conflict-engine";
import { computeLimitationAndPriority, evaluatePreInstitutionMediation, selectRuleForPracticeArea } from "./statute";
import { isValidConsultationSlot, slotsOverlap } from "./scheduler";
import { canAccessMatterRecord } from "./rbac";
import { generateReferenceNumber, hashEmailForConsent, safeLogEvent } from "./security";
import { FIRM_CONFIG } from "./config";
import {
  SYNTHETIC_COURT_HOLIDAYS,
  SYNTHETIC_DEMO_AUDIT_LOGS,
  SYNTHETIC_DEMO_BOOKINGS,
  SYNTHETIC_DEMO_MATTERS,
  SYNTHETIC_DEMO_RULES,
} from "./mock-data";
import type {
  AuditLogEntry,
  AuthenticatedUser,
  BookingRecord,
  ConsentPurpose,
  ConsentRecord,
  CourtHoliday,
  GrievanceRequestRecord,
  LimitationRule,
  MatterRecord,
  MatterStatus,
  MediationStatus,
  PartyRecord,
} from "./types";
import type { FullIntakeInput } from "./schemas";

interface DemoDbState {
  matters: MatterRecord[];
  bookings: BookingRecord[];
  auditLogs: AuditLogEntry[];
  rules: LimitationRule[];
  holidays: CourtHoliday[];
  consents: ConsentRecord[];
  grievances: GrievanceRequestRecord[];
}

declare global {
  var __civilLawDemoDb: DemoDbState | undefined;
}

function getDemoDb(): DemoDbState {
  if (!globalThis.__civilLawDemoDb) {
    globalThis.__civilLawDemoDb = {
      matters: structuredClone(SYNTHETIC_DEMO_MATTERS),
      bookings: structuredClone(SYNTHETIC_DEMO_BOOKINGS),
      auditLogs: structuredClone(SYNTHETIC_DEMO_AUDIT_LOGS),
      rules: structuredClone(SYNTHETIC_DEMO_RULES),
      holidays: structuredClone(SYNTHETIC_COURT_HOLIDAYS),
      consents: [],
      grievances: [],
    };
  }
  return globalThis.__civilLawDemoDb;
}

function assertBackendAvailable(): "supabase" | "demo" {
  if (isSupabaseConfigured()) return "supabase";
  if (isDemoModeAllowed()) return "demo";
  throw new Error("Database backend is not configured for production");
}

function mapSupabaseMatter(row: Record<string, unknown>): MatterRecord {
  const client = (row.clients as Record<string, unknown> | null) ?? {};
  const rawParties = Array.isArray(row.parties) ? (row.parties as Array<Record<string, unknown>>) : [];
  const rawTimeline = Array.isArray(row.timeline_events)
    ? (row.timeline_events as Array<Record<string, unknown>>)
    : [];
  const rawConflicts = Array.isArray(row.conflict_checks)
    ? (row.conflict_checks as Array<Record<string, unknown>>)
    : [];
  const rawDocs = Array.isArray(row.documents) ? (row.documents as Array<Record<string, unknown>>) : [];

  const latestConflict = rawConflicts[0];
  return {
    id: String(row.id),
    referenceNumber: String(row.reference_number),
    clientName: String(client.full_name ?? "Restricted"),
    clientOrganization: (client.organization as string | null) ?? null,
    clientEmail: String(client.email ?? ""),
    clientPhone: String(client.phone ?? ""),
    preferredTimezone: String(client.preferred_timezone ?? "Asia/Kolkata"),
    practiceArea: row.practice_area as MatterRecord["practiceArea"],
    claimType: String(row.claim_type),
    matterSummary: String(row.matter_summary),
    damages: {
      principalPaise: Number(row.principal_paise ?? 0),
      interestPaise: Number(row.interest_paise ?? 0),
      consequentialLossPaise: Number(row.consequential_loss_paise ?? 0),
      costsPaise: Number(row.costs_paise ?? 0),
    },
    pecuniaryJurisdictionNote: (row.pecuniary_jurisdiction_note as string | null) ?? null,
    territorialJurisdictionNote: (row.territorial_jurisdiction_note as string | null) ?? null,
    commercialSuitS12aRequired: Boolean(row.commercial_suit_s12a_required),
    urgentInterimReliefSought: Boolean(row.urgent_interim_relief_sought),
    mediationStatus: (row.mediation_status as MediationStatus) ?? "not_applicable",
    limitationRuleId: (row.limitation_rule_id as string | null) ?? null,
    limitationRuleCode: String(row.limitation_rule_code ?? "NEEDS_ADVOCATE_REVIEW"),
    limitationRuleVersion: Number(row.limitation_rule_version ?? 1),
    computedLimitationDate: (row.computed_limitation_date as string | null) ?? null,
    limitationBasis: String(row.limitation_basis ?? "NEEDS_ADVOCATE_REVIEW"),
    limitationOverrideDate: (row.limitation_override_date as string | null) ?? null,
    limitationOverrideReason: (row.limitation_override_reason as string | null) ?? null,
    limitationOverrideBy: (row.limitation_override_by as string | null) ?? null,
    limitationOverrideAt: (row.limitation_override_at as string | null) ?? null,
    priority: (row.priority as MatterRecord["priority"]) ?? "manual_review",
    priorityDriver: String(row.priority_driver ?? "missing_or_uncertain_dates"),
    needsManualReview: Boolean(row.needs_manual_review ?? true),
    status: row.status as MatterStatus,
    assignedTo: (row.assigned_to as string | null) ?? null,
    internalNotes: (row.internal_notes as string | null) ?? null,
    conflictStatus: (row.conflict_status as MatterRecord["conflictStatus"]) ?? "pending",
    legalHold: Boolean(row.legal_hold),
    parties: rawParties.map((p) => ({
      id: String(p.id),
      matterId: String(p.matter_id),
      role: p.role as PartyRecord["role"],
      fullName: String(p.full_name),
      normalizedName: String(p.normalized_name),
      organization: (p.organization as string | null) ?? null,
      notes: (p.notes as string | null) ?? null,
    })),
    conflictCheck: latestConflict
      ? {
          id: String(latestConflict.id),
          matterId: String(latestConflict.matter_id),
          status: latestConflict.status as MatterRecord["conflictStatus"],
          riskScore: latestConflict.risk_score as "low" | "medium" | "high",
          matches: (latestConflict.match_summary as NonNullable<MatterRecord["conflictCheck"]>["matches"]) ?? [],
          manualDecisionBy: (latestConflict.manual_decision_by as string | null) ?? null,
          manualDecisionNotes: (latestConflict.manual_decision_notes as string | null) ?? null,
          manualDecisionAt: (latestConflict.manual_decision_at as string | null) ?? null,
          createdAt: String(latestConflict.created_at),
        }
      : undefined,
    timelineEvents: rawTimeline.map((e) => ({
      id: String(e.id),
      matterId: String(e.matter_id),
      eventType: e.event_type as MatterRecord["timelineEvents"][number]["eventType"],
      eventDate: (e.event_date as string | null) ?? null,
      isDateUncertain: Boolean(e.is_date_uncertain),
      description: String(e.description),
      createdAt: String(e.created_at),
    })),
    documents: rawDocs.map((d) => ({
      id: String(d.id),
      matterId: String(d.matter_id),
      storagePath: String(d.storage_path),
      originalFilename: String(d.original_filename),
      mimeType: String(d.mime_type),
      sizeBytes: Number(d.size_bytes),
      scanStatus: d.scan_status as MatterRecord["documents"][number]["scanStatus"],
      createdAt: String(d.created_at),
    })),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function appendAuditLog(entry: Omit<AuditLogEntry, "id" | "createdAt">): Promise<void> {
  const mode = assertBackendAvailable();
  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("audit_logs").insert({
      actor_id: entry.actorId === "system" ? null : entry.actorId,
      actor_role: entry.actorRole,
      action: entry.action,
      resource_type: entry.resourceType,
      resource_id: entry.resourceId,
      metadata: entry.metadata,
    });
    if (error) {
      safeLogEvent("audit_log_write_failed", {
        route: "appendAuditLog",
        code: error.code ?? "db_error",
        status: 500,
      });
    }
    return;
  }

  getDemoDb().auditLogs.unshift({
    ...entry,
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  });
}

export async function createIntakeMatter(input: FullIntakeInput): Promise<{
  referenceNumber: string;
  conflictStatus: MatterRecord["conflictStatus"];
  priority: MatterRecord["priority"];
  mediationRequired: boolean;
}> {
  const mode = assertBackendAvailable();
  const referenceNumber = generateReferenceNumber("CV");
  const emailHash = hashEmailForConsent(input.party.email);

  const candidates = [
    { role: "client" as const, fullName: input.party.fullName, organization: input.party.organization || null },
    { role: "opposing" as const, fullName: input.conflict.opposingPartyName, organization: input.conflict.opposingOrganization || null },
    ...input.conflict.additionalParties.map((p) => ({
      role: p.role,
      fullName: p.fullName,
      organization: p.organization || null,
    })),
  ];

  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();

    const [{ data: existingPartyRows }, { data: ruleRows }, { data: holidayRows }] = await Promise.all([
      admin.from("parties").select("id, matter_id, role, full_name, normalized_name, organization, matters!inner(reference_number)"),
      admin.from("limitation_rules").select("*"),
      admin.from("court_holidays").select("*"),
    ]);

    const existingParties: ExistingPartyEntry[] = (existingPartyRows ?? []).map((p) => {
      const m = p.matters as { reference_number?: string } | null;
      return {
        id: String(p.id),
        matterId: String(p.matter_id),
        matterReference: String(m?.reference_number ?? "UNKNOWN"),
        role: p.role as PartyRecord["role"],
        fullName: String(p.full_name),
        normalizedName: String(p.normalized_name),
        organization: (p.organization as string | null) ?? null,
      };
    });

    const rules: LimitationRule[] = (ruleRows ?? []).map((r) => ({
      id: String(r.id),
      code: String(r.code),
      version: Number(r.version),
      practiceArea: r.practice_area as LimitationRule["practiceArea"],
      claimType: String(r.claim_type),
      statuteReference: String(r.statute_reference),
      periodYears: r.period_years as number | null,
      periodDays: r.period_days as number | null,
      triggerDescription: String(r.trigger_description),
      isCommercialEligible: Boolean(r.is_commercial_eligible),
      reviewStatus: r.review_status as LimitationRule["reviewStatus"],
    }));

    const holidays: CourtHoliday[] = (holidayRows ?? []).map((h) => ({
      id: String(h.id),
      courtName: String(h.court_name),
      holidayDate: String(h.holiday_date),
      label: String(h.label),
      reviewStatus: h.review_status as CourtHoliday["reviewStatus"],
    }));

    const rule = selectRuleForPracticeArea(input.party.practiceArea, rules.length > 0 ? rules : undefined);
    const conflict = runConflictScreening(candidates, existingParties);
    const mediation = evaluatePreInstitutionMediation({
      rule,
      commercialSuitSelected: input.timeline.commercialSuitCheck,
      urgentInterimReliefSought: input.timeline.urgentInterimReliefSought,
    });
    const limitation = computeLimitationAndPriority({
      rule,
      timelineEvents: input.timeline.events.map((e) => ({
        eventType: e.eventType,
        eventDate: e.eventDate ? e.eventDate : null,
        isDateUncertain: e.isDateUncertain,
        description: e.description,
      })),
      commercialSuitSelected: input.timeline.commercialSuitCheck,
      urgentInterimReliefSought: input.timeline.urgentInterimReliefSought,
      courtHolidays: holidays,
    });

    const { data: clientRow, error: clientErr } = await admin
      .from("clients")
      .insert({
        full_name: input.party.fullName,
        organization: input.party.organization || null,
        email: input.party.email,
        phone: input.party.phone,
        preferred_timezone: input.party.preferredTimezone,
      })
      .select("id")
      .single();
    if (clientErr || !clientRow) throw new Error("Failed to create client record");

    const { data: matterRow, error: matterErr } = await admin
      .from("matters")
      .insert({
        reference_number: referenceNumber,
        client_id: clientRow.id,
        practice_area: input.party.practiceArea,
        claim_type: input.party.claimType,
        matter_summary: input.party.matterSummary,
        principal_paise: input.damages.principalPaise,
        interest_paise: input.damages.interestPaise,
        consequential_loss_paise: input.damages.consequentialLossPaise,
        costs_paise: input.damages.costsPaise,
        pecuniary_jurisdiction_note: input.party.pecuniaryJurisdictionNote || null,
        territorial_jurisdiction_note: input.party.territorialJurisdictionNote || null,
        commercial_suit_s12a_required: mediation.required,
        urgent_interim_relief_sought: input.timeline.urgentInterimReliefSought,
        mediation_status: mediation.status,
        limitation_rule_id: rule.id.startsWith("rule-") ? null : rule.id,
        computed_limitation_date: limitation.computedDate,
        limitation_basis: limitation.basis,
        priority: limitation.priority,
        priority_driver: limitation.driver,
        needs_manual_review: limitation.needsManualReview,
        status: conflict.status === "potential_match" ? "conflict_review" : "intake",
        conflict_status: conflict.status,
      })
      .select("id")
      .single();
    if (matterErr || !matterRow) throw new Error("Failed to create matter record");

    const childWrites = await Promise.all([
      admin.from("parties").insert(
        candidates.map((c) => ({
          matter_id: matterRow.id,
          role: c.role,
          full_name: c.fullName,
          normalized_name: normalizeEntityName(c.fullName),
          organization: c.organization,
        }))
      ),
      admin.from("conflict_checks").insert({
        matter_id: matterRow.id,
        status: conflict.status,
        risk_score: conflict.riskScore,
        matched_party_ids: conflict.matches.map((m) => m.matchedPartyId),
        match_summary: conflict.matches,
      }),
      admin.from("timeline_events").insert(
        input.timeline.events.map((e) => ({
          matter_id: matterRow.id,
          event_type: e.eventType,
          event_date: e.eventDate ? e.eventDate : null,
          is_date_uncertain: e.isDateUncertain,
          description: e.description,
        }))
      ),
      admin.from("consent_records").insert([
        {
          client_id: clientRow.id,
          subject_email_hash: emailHash,
          purpose: "intake_processing" satisfies ConsentPurpose,
          notice_version: FIRM_CONFIG.noticeVersion,
          granted: true,
        },
        {
          client_id: clientRow.id,
          subject_email_hash: emailHash,
          purpose: "conflict_screening" satisfies ConsentPurpose,
          notice_version: FIRM_CONFIG.noticeVersion,
          granted: true,
        },
        ...(input.damages.consentDocumentStorage
          ? [
              {
                client_id: clientRow.id,
                subject_email_hash: emailHash,
                purpose: "document_storage" satisfies ConsentPurpose,
                notice_version: FIRM_CONFIG.noticeVersion,
                granted: true,
              },
            ]
          : []),
      ]),
      admin.from("background_jobs").insert({
        job_type: "intake_notification",
        payload: { matter_ref: referenceNumber, conflict_risk: conflict.riskScore },
      }),
      ...(input.documents.length > 0 && input.damages.consentDocumentStorage
        ? [
            admin.from("documents").insert(
              input.documents.map((d) => ({
                matter_id: matterRow.id,
                storage_path: `${matterRow.id}/${crypto.randomUUID()}`,
                original_filename: d.originalFilename,
                mime_type: d.mimeType,
                size_bytes: d.sizeBytes,
                scan_status: "pending",
              }))
            ),
          ]
        : []),
    ]);

    const failedChild = childWrites.find((res) => Boolean(res.error));
    if (failedChild?.error) {
      safeLogEvent("intake_child_write_failed", {
        route: "createIntakeMatter",
        code: failedChild.error.code ?? "db_error",
        status: 500,
      });
      throw new Error("Failed to persist complete intake records");
    }

    return {
      referenceNumber,
      conflictStatus: conflict.status,
      priority: limitation.priority,
      mediationRequired: mediation.required,
    };
  }

  // Demo mode repository
  const db = getDemoDb();
  const existingParties: ExistingPartyEntry[] = db.matters.flatMap((m) =>
    m.parties.map((p) => ({ ...p, matterReference: m.referenceNumber }))
  );

  const rule = selectRuleForPracticeArea(input.party.practiceArea, db.rules);
  const conflict = runConflictScreening(candidates, existingParties);
  const mediation = evaluatePreInstitutionMediation({
    rule,
    commercialSuitSelected: input.timeline.commercialSuitCheck,
    urgentInterimReliefSought: input.timeline.urgentInterimReliefSought,
  });
  const limitation = computeLimitationAndPriority({
    rule,
    timelineEvents: input.timeline.events.map((e) => ({
      eventType: e.eventType,
      eventDate: e.eventDate ? e.eventDate : null,
      isDateUncertain: e.isDateUncertain,
      description: e.description,
    })),
    commercialSuitSelected: input.timeline.commercialSuitCheck,
    urgentInterimReliefSought: input.timeline.urgentInterimReliefSought,
    courtHolidays: db.holidays,
  });

  const matterId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  const newMatter: MatterRecord = {
    id: matterId,
    referenceNumber,
    clientName: input.party.fullName,
    clientOrganization: input.party.organization || null,
    clientEmail: input.party.email,
    clientPhone: input.party.phone,
    preferredTimezone: input.party.preferredTimezone,
    practiceArea: input.party.practiceArea,
    claimType: input.party.claimType,
    matterSummary: input.party.matterSummary,
    damages: {
      principalPaise: input.damages.principalPaise,
      interestPaise: input.damages.interestPaise,
      consequentialLossPaise: input.damages.consequentialLossPaise,
      costsPaise: input.damages.costsPaise,
    },
    pecuniaryJurisdictionNote: input.party.pecuniaryJurisdictionNote || null,
    territorialJurisdictionNote: input.party.territorialJurisdictionNote || null,
    commercialSuitS12aRequired: mediation.required,
    urgentInterimReliefSought: input.timeline.urgentInterimReliefSought,
    mediationStatus: mediation.status,
    limitationRuleId: rule.id,
    limitationRuleCode: rule.code,
    limitationRuleVersion: rule.version,
    computedLimitationDate: limitation.computedDate,
    limitationBasis: limitation.basis,
    priority: limitation.priority,
    priorityDriver: limitation.driver,
    needsManualReview: limitation.needsManualReview,
    status: conflict.status === "potential_match" ? "conflict_review" : "intake",
    assignedTo: null,
    conflictStatus: conflict.status,
    legalHold: false,
    parties: candidates.map((c) => ({
      id: crypto.randomUUID(),
      matterId,
      role: c.role,
      fullName: c.fullName,
      normalizedName: normalizeEntityName(c.fullName),
      organization: c.organization,
    })),
    conflictCheck: {
      id: crypto.randomUUID(),
      matterId,
      status: conflict.status,
      riskScore: conflict.riskScore,
      matches: conflict.matches,
      createdAt: nowIso,
    },
    timelineEvents: input.timeline.events.map((e) => ({
      id: crypto.randomUUID(),
      matterId,
      eventType: e.eventType,
      eventDate: e.eventDate ? e.eventDate : null,
      isDateUncertain: e.isDateUncertain,
      description: e.description,
      createdAt: nowIso,
    })),
    documents: input.damages.consentDocumentStorage
      ? input.documents.map((d) => ({
          id: crypto.randomUUID(),
          matterId,
          storagePath: `${matterId}/${crypto.randomUUID()}`,
          originalFilename: d.originalFilename,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
          scanStatus: "pending",
          createdAt: nowIso,
        }))
      : [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.matters.unshift(newMatter);
  db.consents.push(
    {
      id: crypto.randomUUID(),
      subjectEmailHash: emailHash,
      purpose: "intake_processing",
      noticeVersion: FIRM_CONFIG.noticeVersion,
      granted: true,
      grantedAt: nowIso,
    },
    {
      id: crypto.randomUUID(),
      subjectEmailHash: emailHash,
      purpose: "conflict_screening",
      noticeVersion: FIRM_CONFIG.noticeVersion,
      granted: true,
      grantedAt: nowIso,
    },
    ...(input.damages.consentDocumentStorage
      ? [
          {
            id: crypto.randomUUID(),
            subjectEmailHash: emailHash,
            purpose: "document_storage" as const,
            noticeVersion: FIRM_CONFIG.noticeVersion,
            granted: true,
            grantedAt: nowIso,
          },
        ]
      : [])
  );

  return {
    referenceNumber,
    conflictStatus: conflict.status,
    priority: limitation.priority,
    mediationRequired: mediation.required,
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listMattersForUser(user: AuthenticatedUser): Promise<MatterRecord[]> {
  const mode = assertBackendAvailable();
  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("matters")
      .select("*, clients(*), parties(*), conflict_checks(*), timeline_events(*), documents(*)")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) {
      safeLogEvent("matters_list_failed", {
        route: "listMattersForUser",
        code: error.code ?? "db_error",
        status: 500,
      });
      throw new Error("Unable to load matters");
    }
    return (data ?? [])
      .map((row) => mapSupabaseMatter(row as Record<string, unknown>))
      .filter((m) => canAccessMatterRecord(user, m));
  }

  return getDemoDb().matters.filter((m) => canAccessMatterRecord(user, m));
}

export async function getMatterForUser(
  user: AuthenticatedUser,
  matterId: string
): Promise<MatterRecord | null> {
  const mode = assertBackendAvailable();
  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const query = admin
      .from("matters")
      .select("*, clients(*), parties(*), conflict_checks(*), timeline_events(*), documents(*)");
    const { data, error } = await (UUID_REGEX.test(matterId)
      ? query.eq("id", matterId).maybeSingle()
      : query.eq("reference_number", matterId).maybeSingle());
    if (error) {
      safeLogEvent("matter_fetch_failed", {
        route: "getMatterForUser",
        code: error.code ?? "db_error",
        status: 500,
      });
      return null;
    }
    if (!data) return null;
    const mapped = mapSupabaseMatter(data as Record<string, unknown>);
    return canAccessMatterRecord(user, mapped) ? mapped : null;
  }

  const found =
    getDemoDb().matters.find((m) => m.id === matterId || m.referenceNumber === matterId) ?? null;
  return found && canAccessMatterRecord(user, found) ? found : null;
}

export async function decideConflictCheck(
  user: AuthenticatedUser,
  matterId: string,
  decision: "cleared" | "blocked",
  notes: string
): Promise<MatterRecord> {
  const mode = assertBackendAvailable();
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const existing = await getMatterForUser(user, matterId);
    if (!existing) throw new Error("Matter not found or access denied");
    const admin = createSupabaseAdminClient();
    const { error: ccErr } = await admin
      .from("conflict_checks")
      .update({
        status: decision,
        manual_decision_by: user.id,
        manual_decision_notes: notes,
        manual_decision_at: nowIso,
      })
      .eq("matter_id", existing.id);
    if (ccErr) throw new Error("Failed to update conflict check");
    const { error: mErr } = await admin
      .from("matters")
      .update({
        conflict_status: decision,
        status: decision === "cleared" ? "under_review" : "closed",
      })
      .eq("id", existing.id);
    if (mErr) throw new Error("Failed to update matter status");
    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "conflict_decision",
      resourceType: "matter",
      resourceId: existing.referenceNumber,
      metadata: { decision },
    });
    const updated = await getMatterForUser(user, existing.id);
    if (!updated) throw new Error("Failed to reload matter");
    return updated;
  }

  const db = getDemoDb();
  const matter = db.matters.find((m) => m.id === matterId || m.referenceNumber === matterId);
  if (!matter || !canAccessMatterRecord(user, matter)) {
    throw new Error("Matter not found or access denied");
  }
  matter.conflictStatus = decision;
  matter.status = decision === "cleared" ? "under_review" : "closed";
  if (matter.conflictCheck) {
    matter.conflictCheck.status = decision;
    matter.conflictCheck.manualDecisionBy = user.id;
    matter.conflictCheck.manualDecisionNotes = notes;
    matter.conflictCheck.manualDecisionAt = nowIso;
  }
  matter.updatedAt = nowIso;
  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "conflict_decision",
    resourceType: "matter",
    resourceId: matter.referenceNumber,
    metadata: { decision },
  });
  return matter;
}

export async function overrideMatterLimitation(
  user: AuthenticatedUser,
  matterId: string,
  overrideDate: string,
  reason: string
): Promise<MatterRecord> {
  const mode = assertBackendAvailable();
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const existing = await getMatterForUser(user, matterId);
    if (!existing) throw new Error("Matter not found or access denied");
    const admin = createSupabaseAdminClient();
    const [{ data: ruleRows }, { data: holidayRows }] = await Promise.all([
      admin.from("limitation_rules").select("*"),
      admin.from("court_holidays").select("*"),
    ]);
    const rules: LimitationRule[] = (ruleRows ?? []).map((r) => ({
      id: String(r.id),
      code: String(r.code),
      version: Number(r.version),
      practiceArea: r.practice_area as LimitationRule["practiceArea"],
      claimType: String(r.claim_type),
      statuteReference: String(r.statute_reference),
      periodYears: r.period_years as number | null,
      periodDays: r.period_days as number | null,
      triggerDescription: String(r.trigger_description),
      isCommercialEligible: Boolean(r.is_commercial_eligible),
      reviewStatus: r.review_status as LimitationRule["reviewStatus"],
    }));
    const holidays: CourtHoliday[] = (holidayRows ?? []).map((h) => ({
      id: String(h.id),
      courtName: String(h.court_name),
      holidayDate: String(h.holiday_date),
      label: String(h.label),
      reviewStatus: h.review_status as CourtHoliday["reviewStatus"],
    }));
    const rule = selectRuleForPracticeArea(
      existing.practiceArea,
      rules.length > 0 ? rules : undefined
    );
    const computed = computeLimitationAndPriority({
      rule,
      timelineEvents: existing.timelineEvents,
      commercialSuitSelected: existing.commercialSuitS12aRequired,
      urgentInterimReliefSought: existing.urgentInterimReliefSought,
      overrideDate,
      overrideReason: reason,
      courtHolidays: holidays,
    });
    const { error: updErr } = await admin
      .from("matters")
      .update({
        computed_limitation_date: computed.computedDate,
        limitation_basis: computed.basis,
        limitation_override_date: overrideDate,
        limitation_override_reason: reason,
        limitation_override_by: user.id,
        limitation_override_at: nowIso,
        priority: computed.priority,
        priority_driver: computed.driver,
        needs_manual_review: false,
      })
      .eq("id", existing.id);
    if (updErr) throw new Error("Failed to apply limitation override");
    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "override",
      resourceType: "matter",
      resourceId: existing.referenceNumber,
      metadata: { override_date: overrideDate },
    });
    const updated = await getMatterForUser(user, existing.id);
    if (!updated) throw new Error("Failed to reload matter");
    return updated;
  }

  const db = getDemoDb();
  const matter = db.matters.find((m) => m.id === matterId || m.referenceNumber === matterId);
  if (!matter || !canAccessMatterRecord(user, matter)) {
    throw new Error("Matter not found or access denied");
  }
  const rule = selectRuleForPracticeArea(matter.practiceArea, db.rules);
  const computed = computeLimitationAndPriority({
    rule,
    timelineEvents: matter.timelineEvents,
    commercialSuitSelected: matter.commercialSuitS12aRequired,
    urgentInterimReliefSought: matter.urgentInterimReliefSought,
    overrideDate,
    overrideReason: reason,
    courtHolidays: db.holidays,
  });
  matter.computedLimitationDate = computed.computedDate;
  matter.limitationBasis = computed.basis;
  matter.limitationOverrideDate = overrideDate;
  matter.limitationOverrideReason = reason;
  matter.limitationOverrideBy = user.id;
  matter.limitationOverrideAt = nowIso;
  matter.priority = computed.priority;
  matter.priorityDriver = computed.driver;
  matter.needsManualReview = false;
  matter.updatedAt = nowIso;
  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "override",
    resourceType: "matter",
    resourceId: matter.referenceNumber,
    metadata: { override_date: overrideDate },
  });
  return matter;
}

export async function updateMatterWorkflow(
  user: AuthenticatedUser,
  input: {
    matterId: string;
    status?: MatterStatus;
    assignedTo?: string | null;
    internalNotes?: string;
    mediationStatus?: MediationStatus;
  }
): Promise<MatterRecord> {
  const mode = assertBackendAvailable();
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const existing = await getMatterForUser(user, input.matterId);
    if (!existing) throw new Error("Matter not found or access denied");
    const patch: Record<string, unknown> = {};
    if (input.status !== undefined) patch.status = input.status;
    if (input.assignedTo !== undefined) patch.assigned_to = input.assignedTo;
    if (input.internalNotes !== undefined) patch.internal_notes = input.internalNotes;
    if (input.mediationStatus !== undefined) patch.mediation_status = input.mediationStatus;
    const admin = createSupabaseAdminClient();
    const { error: updErr } = await admin.from("matters").update(patch).eq("id", existing.id);
    if (updErr) throw new Error("Failed to update matter workflow");
    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "update",
      resourceType: "matter",
      resourceId: existing.referenceNumber,
      metadata: { fields: Object.keys(patch).join(",") },
    });
    const updated = await getMatterForUser(user, existing.id);
    if (!updated) throw new Error("Failed to reload matter");
    return updated;
  }

  const db = getDemoDb();
  const matter = db.matters.find((m) => m.id === input.matterId || m.referenceNumber === input.matterId);
  if (!matter || !canAccessMatterRecord(user, matter)) {
    throw new Error("Matter not found or access denied");
  }
  const changed: string[] = [];
  if (input.status !== undefined) {
    matter.status = input.status;
    changed.push("status");
  }
  if (input.assignedTo !== undefined) {
    matter.assignedTo = input.assignedTo;
    changed.push("assignedTo");
  }
  if (input.internalNotes !== undefined) {
    matter.internalNotes = input.internalNotes;
    changed.push("internalNotes");
  }
  if (input.mediationStatus !== undefined) {
    matter.mediationStatus = input.mediationStatus;
    changed.push("mediationStatus");
  }
  matter.updatedAt = nowIso;
  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "update",
    resourceType: "matter",
    resourceId: matter.referenceNumber,
    metadata: { fields: changed.join(",") },
  });
  return matter;
}

export async function listPublicBookingsSnapshot(): Promise<{
  bookings: Array<Pick<BookingRecord, "slotStartUtc" | "slotEndUtc" | "status">>;
  holidays: CourtHoliday[];
}> {
  const mode = assertBackendAvailable();
  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const [{ data: bookingRows }, { data: holidayRows }] = await Promise.all([
      admin
        .from("bookings")
        .select("slot_start_utc, slot_end_utc, status")
        .in("status", ["pending_conflict", "confirmed", "rescheduled"]),
      admin.from("court_holidays").select("*").eq("review_status", "APPROVED"),
    ]);
    return {
      bookings: (bookingRows ?? []).map((b) => ({
        slotStartUtc: String(b.slot_start_utc),
        slotEndUtc: String(b.slot_end_utc),
        status: b.status as BookingRecord["status"],
      })),
      holidays: (holidayRows ?? []).map((h) => ({
        id: String(h.id),
        courtName: String(h.court_name),
        holidayDate: String(h.holiday_date),
        label: String(h.label),
        reviewStatus: h.review_status as CourtHoliday["reviewStatus"],
      })),
    };
  }

  const db = getDemoDb();
  return {
    bookings: db.bookings.map((b) => ({
      slotStartUtc: b.slotStartUtc,
      slotEndUtc: b.slotEndUtc,
      status: b.status,
    })),
    holidays: db.holidays,
  };
}

export async function listBookingsForStaff(user?: AuthenticatedUser): Promise<BookingRecord[]> {
  const mode = assertBackendAvailable();
  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("bookings")
      .select("*")
      .order("slot_start_utc", { ascending: true })
      .limit(100);
    if (error) {
      safeLogEvent("bookings_list_failed", {
        route: "listBookingsForStaff",
        code: error.code ?? "db_error",
        status: 500,
      });
      throw new Error("Unable to load bookings");
    }
    const mapped = (data ?? []).map((b) => ({
      id: String(b.id),
      referenceNumber: String(b.reference_number),
      matterId: (b.matter_id as string | null) ?? null,
      advocateId: (b.advocate_id as string | null) ?? null,
      clientName: String(b.client_name),
      clientEmail: String(b.client_email),
      clientTimezone: String(b.client_timezone),
      slotStartUtc: String(b.slot_start_utc),
      slotEndUtc: String(b.slot_end_utc),
      status: b.status as BookingRecord["status"],
      conflictCleared: Boolean(b.conflict_cleared),
      rescheduleCount: Number(b.reschedule_count ?? 0),
      cancellationReason: (b.cancellation_reason as string | null) ?? null,
      createdAt: String(b.created_at),
      updatedAt: String(b.updated_at),
    }));
    if (!user || user.role === "partner") return mapped;
    return mapped.filter((b) => !b.advocateId || b.advocateId === user.id);
  }
  const all = [...getDemoDb().bookings].sort((a, b) => a.slotStartUtc.localeCompare(b.slotStartUtc));
  if (!user || user.role === "partner") return all;
  return all.filter((b) => !b.advocateId || b.advocateId === user.id);
}

export async function createConsultationBooking(input: {
  clientName: string;
  clientEmail: string;
  clientTimezone: string;
  matterReference?: string;
  slotStartUtc: string;
  slotEndUtc: string;
}): Promise<BookingRecord> {
  const mode = assertBackendAvailable();

  const referenceNumber = generateReferenceNumber("BK");
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { data: holidayRows } = await admin
      .from("court_holidays")
      .select("*")
      .eq("review_status", "APPROVED");
    const holidays: CourtHoliday[] = (holidayRows ?? []).map((h) => ({
      id: String(h.id),
      courtName: String(h.court_name),
      holidayDate: String(h.holiday_date),
      label: String(h.label),
      reviewStatus: h.review_status as CourtHoliday["reviewStatus"],
    }));
    const slotCheck = isValidConsultationSlot(input.slotStartUtc, input.slotEndUtc, holidays);
    if (!slotCheck.valid) {
      throw new Error(slotCheck.reason ?? "Invalid slot time range.");
    }

    const { data, error } = await admin
      .from("bookings")
      .insert({
        reference_number: referenceNumber,
        client_name: input.clientName,
        client_email: input.clientEmail,
        client_timezone: input.clientTimezone,
        slot_start_utc: input.slotStartUtc,
        slot_end_utc: input.slotEndUtc,
        status: "pending_conflict",
        conflict_cleared: false,
      })
      .select("*")
      .single();

    if (error) {
      // Postgres exclusion violation code 23P01
      if (error.code === "23P01") {
        throw new Error("That consultation slot was just reserved. Please select another time.");
      }
      throw new Error("Could not create booking");
    }

    const { error: consentErr } = await admin.from("consent_records").insert({
      subject_email_hash: hashEmailForConsent(input.clientEmail),
      purpose: "consultation_scheduling",
      notice_version: FIRM_CONFIG.noticeVersion,
      granted: true,
    });
    if (consentErr) {
      safeLogEvent("booking_consent_write_failed", {
        route: "createConsultationBooking",
        code: consentErr.code ?? "db_error",
        status: 500,
      });
    }

    return {
      id: String(data.id),
      referenceNumber,
      clientName: input.clientName,
      clientEmail: input.clientEmail,
      clientTimezone: input.clientTimezone,
      slotStartUtc: input.slotStartUtc,
      slotEndUtc: input.slotEndUtc,
      status: "pending_conflict",
      conflictCleared: false,
      rescheduleCount: 0,
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  // Demo mode slot validation & atomic overlap prevention
  const db = getDemoDb();
  const slotCheck = isValidConsultationSlot(input.slotStartUtc, input.slotEndUtc, db.holidays);
  if (!slotCheck.valid) {
    throw new Error(slotCheck.reason ?? "Invalid slot time range.");
  }
  const conflict = db.bookings.some(
    (b) =>
      (b.status === "pending_conflict" || b.status === "confirmed" || b.status === "rescheduled") &&
      slotsOverlap(b.slotStartUtc, b.slotEndUtc, input.slotStartUtc, input.slotEndUtc)
  );
  if (conflict) {
    throw new Error("That consultation slot is already reserved. Please select another time.");
  }

  const booking: BookingRecord = {
    id: crypto.randomUUID(),
    referenceNumber,
    matterReference: input.matterReference || null,
    clientName: input.clientName,
    clientEmail: input.clientEmail,
    clientTimezone: input.clientTimezone,
    slotStartUtc: input.slotStartUtc,
    slotEndUtc: input.slotEndUtc,
    status: "pending_conflict",
    conflictCleared: false,
    rescheduleCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.bookings.push(booking);
  return booking;
}

export async function manageBookingRecord(
  user: AuthenticatedUser,
  input: {
    bookingId: string;
    action: "confirm_after_conflict" | "reschedule" | "cancel";
    newSlotStartUtc?: string;
    newSlotEndUtc?: string;
    reason?: string;
  }
): Promise<BookingRecord> {
  const mode = assertBackendAvailable();
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin
      .from("bookings")
      .select("*")
      .eq("id", input.bookingId)
      .single();
    if (!existing) throw new Error("Booking not found");

    const patch: Record<string, unknown> = {};
    if (input.action === "confirm_after_conflict") {
      if (user.role === "clerk") {
        throw new Error("Only an associate or partner can confirm conflict clearance for a consultation.");
      }
      patch.status = "confirmed";
      patch.conflict_cleared = true;
    } else if (input.action === "cancel") {
      patch.status = "cancelled";
      patch.cancellation_reason = input.reason ?? "Cancelled by staff";
    } else if (input.action === "reschedule") {
      if (!input.newSlotStartUtc || !input.newSlotEndUtc) {
        throw new Error("New slot start and end times are required to reschedule.");
      }
      const { data: holidayRows } = await admin
        .from("court_holidays")
        .select("*")
        .eq("review_status", "APPROVED");
      const holidays: CourtHoliday[] = (holidayRows ?? []).map((h) => ({
        id: String(h.id),
        courtName: String(h.court_name),
        holidayDate: String(h.holiday_date),
        label: String(h.label),
        reviewStatus: h.review_status as CourtHoliday["reviewStatus"],
      }));
      const slotCheck = isValidConsultationSlot(input.newSlotStartUtc, input.newSlotEndUtc, holidays);
      if (!slotCheck.valid) {
        throw new Error(slotCheck.reason ?? "Invalid slot time range.");
      }
      patch.status = "rescheduled";
      patch.slot_start_utc = input.newSlotStartUtc;
      patch.slot_end_utc = input.newSlotEndUtc;
      patch.reschedule_count = Number(existing.reschedule_count ?? 0) + 1;
    }

    const { data: updated, error } = await admin
      .from("bookings")
      .update(patch)
      .eq("id", input.bookingId)
      .select("*")
      .single();
    if (error || !updated) {
      if (error?.code === "23P01") {
        throw new Error("The requested new slot overlaps an existing booking.");
      }
      throw new Error("Failed to update booking");
    }

    await appendAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "update",
      resourceType: "booking",
      resourceId: String(updated.reference_number),
      metadata: { booking_action: input.action },
    });

    return {
      id: String(updated.id),
      referenceNumber: String(updated.reference_number),
      matterId: (updated.matter_id as string | null) ?? null,
      advocateId: (updated.advocate_id as string | null) ?? null,
      clientName: String(updated.client_name),
      clientEmail: String(updated.client_email),
      clientTimezone: String(updated.client_timezone),
      slotStartUtc: String(updated.slot_start_utc),
      slotEndUtc: String(updated.slot_end_utc),
      status: updated.status as BookingRecord["status"],
      conflictCleared: Boolean(updated.conflict_cleared),
      rescheduleCount: Number(updated.reschedule_count ?? 0),
      cancellationReason: (updated.cancellation_reason as string | null) ?? null,
      createdAt: String(updated.created_at),
      updatedAt: String(updated.updated_at),
    };
  }

  const db = getDemoDb();
  const booking = db.bookings.find((b) => b.id === input.bookingId);
  if (!booking) throw new Error("Booking not found");
  if (user.role !== "partner" && booking.advocateId && booking.advocateId !== user.id) {
    throw new Error("Booking not found");
  }

  if (input.action === "confirm_after_conflict") {
    if (user.role === "clerk") {
      throw new Error("Only an associate or partner can confirm conflict clearance for a consultation.");
    }
    booking.status = "confirmed";
    booking.conflictCleared = true;
  } else if (input.action === "cancel") {
    booking.status = "cancelled";
    booking.cancellationReason = input.reason ?? "Cancelled by staff";
  } else if (input.action === "reschedule") {
    if (!input.newSlotStartUtc || !input.newSlotEndUtc) {
      throw new Error("New slot start and end times are required to reschedule.");
    }
    const slotCheck = isValidConsultationSlot(
      input.newSlotStartUtc,
      input.newSlotEndUtc,
      db.holidays
    );
    if (!slotCheck.valid) {
      throw new Error(slotCheck.reason ?? "Invalid slot time range.");
    }
    const overlap = db.bookings.some(
      (b) =>
        b.id !== booking.id &&
        (b.status === "pending_conflict" || b.status === "confirmed" || b.status === "rescheduled") &&
        slotsOverlap(b.slotStartUtc, b.slotEndUtc, input.newSlotStartUtc!, input.newSlotEndUtc!)
    );
    if (overlap) {
      throw new Error("The requested new slot overlaps an existing booking.");
    }
    booking.status = "rescheduled";
    booking.slotStartUtc = input.newSlotStartUtc;
    booking.slotEndUtc = input.newSlotEndUtc;
    booking.rescheduleCount += 1;
  }
  booking.updatedAt = nowIso;

  await appendAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "update",
    resourceType: "booking",
    resourceId: booking.referenceNumber,
    metadata: { booking_action: input.action },
  });

  return booking;
}

export async function listAuditLogsForPartner(): Promise<AuditLogEntry[]> {
  const mode = assertBackendAvailable();
  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      safeLogEvent("audit_logs_list_failed", {
        route: "listAuditLogsForPartner",
        code: error.code ?? "db_error",
        status: 500,
      });
      throw new Error("Unable to load audit logs");
    }
    return (data ?? []).map((a) => ({
      id: String(a.id),
      actorId: String(a.actor_id ?? "system"),
      actorRole: (a.actor_role as AuditLogEntry["actorRole"]) ?? "partner",
      action: a.action as AuditLogEntry["action"],
      resourceType: String(a.resource_type),
      resourceId: String(a.resource_id),
      metadata: (a.metadata as AuditLogEntry["metadata"]) ?? {},
      createdAt: String(a.created_at),
    }));
  }
  return getDemoDb().auditLogs.slice(0, 100);
}

export async function createGrievanceRequest(input: {
  requestType: GrievanceRequestRecord["requestType"];
  requesterEmail: string;
  details: string;
}): Promise<GrievanceRequestRecord> {
  const mode = assertBackendAvailable();
  const referenceNumber = generateReferenceNumber("GR");
  const nowIso = new Date().toISOString();

  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("grievance_requests")
      .insert({
        reference_number: referenceNumber,
        request_type: input.requestType,
        requester_email: input.requesterEmail,
        details: input.details,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error("Failed to submit request");
    return {
      id: String(data.id),
      referenceNumber,
      requestType: input.requestType,
      requesterEmail: input.requesterEmail,
      details: input.details,
      status: "open",
      createdAt: String(data.created_at),
    };
  }

  const record: GrievanceRequestRecord = {
    id: crypto.randomUUID(),
    referenceNumber,
    requestType: input.requestType,
    requesterEmail: input.requesterEmail,
    details: input.details,
    status: "open",
    createdAt: nowIso,
  };
  getDemoDb().grievances.unshift(record);
  return record;
}

export async function recalculateAllLimitations(): Promise<{ processed: number; manualReview: number; critical: number }> {
  const mode = assertBackendAvailable();
  let processed = 0;
  let manualReview = 0;
  let critical = 0;

  if (mode === "supabase") {
    const admin = createSupabaseAdminClient();
    const [{ data: matters, error: mErr }, { data: rules, error: rErr }, { data: holidays, error: hErr }] =
      await Promise.all([
        admin.from("matters").select("*, timeline_events(*)").neq("status", "closed"),
        admin.from("limitation_rules").select("*"),
        admin.from("court_holidays").select("*"),
      ]);
    if (mErr || rErr || hErr) {
      throw new Error("Failed to load matters or rules for recalculation");
    }

    const mappedRules: LimitationRule[] = (rules ?? []).map((r) => ({
      id: String(r.id),
      code: String(r.code),
      version: Number(r.version),
      practiceArea: r.practice_area as LimitationRule["practiceArea"],
      claimType: String(r.claim_type),
      statuteReference: String(r.statute_reference),
      periodYears: r.period_years as number | null,
      periodDays: r.period_days as number | null,
      triggerDescription: String(r.trigger_description),
      isCommercialEligible: Boolean(r.is_commercial_eligible),
      reviewStatus: r.review_status as LimitationRule["reviewStatus"],
    }));

    const mappedHolidays: CourtHoliday[] = (holidays ?? []).map((h) => ({
      id: String(h.id),
      courtName: String(h.court_name),
      holidayDate: String(h.holiday_date),
      label: String(h.label),
      reviewStatus: h.review_status as CourtHoliday["reviewStatus"],
    }));

    for (const m of matters ?? []) {
      const rule = selectRuleForPracticeArea(m.practice_area as MatterRecord["practiceArea"], mappedRules);
      const events = ((m.timeline_events as Array<Record<string, unknown>>) ?? []).map((e) => ({
        eventType: e.event_type as MatterRecord["timelineEvents"][number]["eventType"],
        eventDate: (e.event_date as string | null) ?? null,
        isDateUncertain: Boolean(e.is_date_uncertain),
        description: String(e.description),
      }));
      const result = computeLimitationAndPriority({
        rule,
        timelineEvents: events,
        commercialSuitSelected: Boolean(m.commercial_suit_s12a_required),
        urgentInterimReliefSought: Boolean(m.urgent_interim_relief_sought),
        overrideDate: (m.limitation_override_date as string | null) ?? null,
        overrideReason: (m.limitation_override_reason as string | null) ?? null,
        courtHolidays: mappedHolidays,
      });

      const { error: updErr } = await admin
        .from("matters")
        .update({
          computed_limitation_date: result.computedDate,
          limitation_basis: result.basis,
          priority: result.priority,
          priority_driver: result.driver,
          needs_manual_review: result.needsManualReview,
        })
        .eq("id", m.id);
      if (updErr) {
        safeLogEvent("limitation_recalc_row_failed", {
          route: "recalculateAllLimitations",
          code: updErr.code ?? "db_error",
          status: 500,
        });
        continue;
      }

      processed += 1;
      if (result.priority === "manual_review") manualReview += 1;
      if (result.priority === "critical") critical += 1;
    }

    return { processed, manualReview, critical };
  }

  const db = getDemoDb();
  for (const m of db.matters) {
    if (m.status === "closed") continue;
    const rule = selectRuleForPracticeArea(m.practiceArea, db.rules);
    const result = computeLimitationAndPriority({
      rule,
      timelineEvents: m.timelineEvents,
      commercialSuitSelected: m.commercialSuitS12aRequired,
      urgentInterimReliefSought: m.urgentInterimReliefSought,
      overrideDate: m.limitationOverrideDate,
      overrideReason: m.limitationOverrideReason,
      courtHolidays: db.holidays,
    });
    m.computedLimitationDate = result.computedDate;
    m.limitationBasis = result.basis;
    m.priority = result.priority;
    m.priorityDriver = result.driver;
    m.needsManualReview = result.needsManualReview;
    processed += 1;
    if (result.priority === "manual_review") manualReview += 1;
    if (result.priority === "critical") critical += 1;
  }
  return { processed, manualReview, critical };
}
