import { describe, expect, it } from "vitest";
import { normalizeEntityName, runConflictScreening } from "@/lib/conflict-engine";
import type { ExistingPartyEntry } from "@/lib/conflict-engine";

const EXISTING: ExistingPartyEntry[] = [
  {
    id: "p1",
    matterId: "m1",
    matterReference: "CV-2026-TEST01",
    role: "opposing",
    fullName: "Sample Logistics Private Limited",
    normalizedName: normalizeEntityName("Sample Logistics Private Limited"),
  },
  {
    id: "p2",
    matterId: "m1",
    matterReference: "CV-2026-TEST01",
    role: "director",
    fullName: "Director Alpha",
    normalizedName: normalizeEntityName("Director Alpha"),
  },
];

describe("conflict-engine", () => {
  it("normalizes corporate suffixes accurately", () => {
    expect(normalizeEntityName("Sample Logistics Pvt. Ltd.")).toBe(
      normalizeEntityName("Sample Logistics LLP")
    );
  });

  it("flags normalized exact and fuzzy matches as high/medium risk", () => {
    const res = runConflictScreening(
      [{ role: "opposing", fullName: "Sample Logistics LLP" }],
      EXISTING
    );
    expect(res.status).toBe("potential_match");
    expect(res.riskScore).toBe("high");
    expect(res.requiresManualClearance).toBe(true);
    expect(res.matches[0]?.matchedMatterRef).toBe("CV-2026-TEST01");
  });

  it("detects matches across directors, aliases, and fuzzy spellings", () => {
    const res = runConflictScreening(
      [{ role: "alias", fullName: "Directorr Alpha" }],
      EXISTING
    );
    expect(res.status).toBe("potential_match");
    expect(res.matches[0]?.matchReason).toBe("director_or_alias");
  });

  it("never auto-clears unmatched submissions", () => {
    const res = runConflictScreening(
      [{ role: "opposing", fullName: "Completely Unrelated Entity" }],
      EXISTING
    );
    expect(res.status).toBe("pending");
    expect(res.matches).toHaveLength(0);
    expect(res.requiresManualClearance).toBe(true);
  });
});
