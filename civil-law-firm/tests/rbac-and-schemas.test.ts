import { describe, expect, it } from "vitest";
import { canAccessMatterRecord, hasPermission } from "@/lib/rbac";
import { damagesStepSchema } from "@/lib/schemas";

describe("RBAC access control matrix", () => {
  const partner = { id: "u-partner", role: "partner" as const };
  const associateA = { id: "u-assoc-a", role: "associate" as const };
  const clerk = { id: "u-clerk", role: "clerk" as const };

  it("prevents clerks from viewing assigned, filed, or closed matters", () => {
    expect(canAccessMatterRecord(clerk, { status: "intake", assignedTo: null })).toBe(true);
    expect(canAccessMatterRecord(clerk, { status: "conflict_review", assignedTo: null })).toBe(true);
    expect(canAccessMatterRecord(clerk, { status: "under_review", assignedTo: null })).toBe(true);
    expect(canAccessMatterRecord(clerk, { status: "assigned", assignedTo: "u-assoc-a" })).toBe(false);
    expect(canAccessMatterRecord(clerk, { status: "filed", assignedTo: "u-partner" })).toBe(false);
    expect(canAccessMatterRecord(clerk, { status: "closed", assignedTo: "u-partner" })).toBe(false);
  });

  it("prevents an associate from reading another associate's assigned or filed matter", () => {
    expect(canAccessMatterRecord(associateA, { status: "assigned", assignedTo: "u-assoc-a" })).toBe(true);
    expect(canAccessMatterRecord(associateA, { status: "assigned", assignedTo: "u-assoc-b" })).toBe(false);
    expect(canAccessMatterRecord(associateA, { status: "filed", assignedTo: "u-partner" })).toBe(false);
    expect(canAccessMatterRecord(partner, { status: "filed", assignedTo: "u-assoc-b" })).toBe(true);
  });

  it("restricts limitation override, CSV export, rule approval, and audit log reads to partners", () => {
    expect(hasPermission("partner", "limitation:override")).toBe(true);
    expect(hasPermission("associate", "limitation:override")).toBe(false);
    expect(hasPermission("clerk", "limitation:override")).toBe(false);

    expect(hasPermission("partner", "export:csv")).toBe(true);
    expect(hasPermission("associate", "export:csv")).toBe(false);
    expect(hasPermission("clerk", "conflict:decide")).toBe(false);

    expect(hasPermission("partner", "audit:read")).toBe(true);
    expect(hasPermission("associate", "audit:read")).toBe(false);
    expect(hasPermission("clerk", "audit:read")).toBe(false);
  });
});

describe("intake damages & consent validation", () => {
  it("enforces integer paise and explicit consent acknowledgements", () => {
    const valid = damagesStepSchema.safeParse({
      principalPaise: 500000,
      interestPaise: 0,
      consequentialLossPaise: 0,
      costsPaise: 25000,
      consentIntakeProcessing: true,
      consentConflictScreening: true,
      consentDocumentStorage: false,
      noAdvocateClientRelationshipAck: true,
    });
    expect(valid.success).toBe(true);

    const floatRejected = damagesStepSchema.safeParse({
      principalPaise: 125.5,
      interestPaise: 0,
      consequentialLossPaise: 0,
      costsPaise: 0,
      consentIntakeProcessing: true,
      consentConflictScreening: true,
      noAdvocateClientRelationshipAck: true,
    });
    expect(floatRejected.success).toBe(false);

    const missingAck = damagesStepSchema.safeParse({
      principalPaise: 1000,
      interestPaise: 0,
      consequentialLossPaise: 0,
      costsPaise: 0,
      consentIntakeProcessing: true,
      consentConflictScreening: true,
      noAdvocateClientRelationshipAck: false,
    });
    expect(missingAck.success).toBe(false);
  });
});
