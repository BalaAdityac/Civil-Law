import type { ConflictMatch, PartyRecord, PartyRole } from "./types";

const CORPORATE_SUFFIXES = [
  "private limited",
  "pvt ltd",
  "pvt",
  "limited",
  "ltd",
  "llp",
  "llc",
  "inc",
  "incorporated",
  "corp",
  "corporation",
  "company",
  "co",
  "holdings",
  "trust",
  "group",
];

export function normalizeEntityName(raw: string): string {
  let cleaned = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const suffix of CORPORATE_SUFFIXES) {
    const pattern = new RegExp(`\\b${suffix}\\b`, "g");
    cleaned = cleaned.replace(pattern, " ");
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

function getBigrams(str: string): Map<string, number> {
  const bigrams = new Map<string, number>();
  if (str.length < 2) {
    if (str.length === 1) bigrams.set(str, 1);
    return bigrams;
  }
  for (let i = 0; i < str.length - 1; i++) {
    const pair = str.slice(i, i + 2);
    bigrams.set(pair, (bigrams.get(pair) ?? 0) + 1);
  }
  return bigrams;
}

/**
 * Sørensen–Dice coefficient on character bigrams combined with token Jaccard overlap.
 * Deterministic and safe for conflict screening alongside Postgres pg_trgm indexes.
 */
export function computeNameSimilarity(aRaw: string, bRaw: string): number {
  const a = normalizeEntityName(aRaw);
  const b = normalizeEntityName(bRaw);
  if (!a || !b) return 0;
  if (a === b) return 1;

  // Bigram Dice score
  const bgA = getBigrams(a);
  const bgB = getBigrams(b);
  let intersection = 0;
  for (const [pair, countA] of bgA) {
    const countB = bgB.get(pair) ?? 0;
    intersection += Math.min(countA, countB);
  }
  const totalBigrams =
    Array.from(bgA.values()).reduce((s, n) => s + n, 0) +
    Array.from(bgB.values()).reduce((s, n) => s + n, 0);
  const dice = totalBigrams === 0 ? 0 : (2 * intersection) / totalBigrams;

  // Token overlap score
  const tokensA = new Set(a.split(" ").filter((t) => t.length > 1));
  const tokensB = new Set(b.split(" ").filter((t) => t.length > 1));
  let tokenMatches = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) tokenMatches += 1;
  }
  const unionSize = new Set([...tokensA, ...tokensB]).size;
  const jaccard = unionSize === 0 ? 0 : tokenMatches / unionSize;

  return Math.max(dice, jaccard * 0.95);
}

export interface ScreeningCandidateParty {
  role: PartyRole;
  fullName: string;
  organization?: string | null;
}

export interface ExistingPartyEntry extends PartyRecord {
  matterReference: string;
}

export interface ConflictScreeningResult {
  status: "pending" | "potential_match";
  riskScore: "low" | "medium" | "high";
  matches: ConflictMatch[];
  requiresManualClearance: true;
}

const FUZZY_MATCH_THRESHOLD = 0.72;
const HIGH_RISK_THRESHOLD = 0.88;

export function runConflictScreening(
  candidates: ScreeningCandidateParty[],
  existingParties: ExistingPartyEntry[]
): ConflictScreeningResult {
  const matches: ConflictMatch[] = [];
  const seenKeys = new Set<string>();

  for (const candidate of candidates) {
    const inputNames = [candidate.fullName, candidate.organization]
      .filter((v): v is string => Boolean(v && v.trim().length >= 2));

    for (const inputName of inputNames) {
      const normalizedInput = normalizeEntityName(inputName);
      if (!normalizedInput) continue;

      for (const existing of existingParties) {
        const existingNames = [existing.fullName, existing.organization]
          .filter((v): v is string => Boolean(v && v.trim().length >= 2));

        for (const existingName of existingNames) {
          const exact = inputName.trim().toLowerCase() === existingName.trim().toLowerCase();
          const normalizedExisting = normalizeEntityName(existingName);
          const normalizedExact = normalizedInput === normalizedExisting;
          const similarity = exact || normalizedExact
            ? 1
            : computeNameSimilarity(inputName, existingName);

          if (similarity < FUZZY_MATCH_THRESHOLD) continue;

          const dedupeKey = `${existing.id}:${normalizedInput}`;
          if (seenKeys.has(dedupeKey)) continue;
          seenKeys.add(dedupeKey);

          const isSecondaryEntity =
            candidate.role === "director" ||
            candidate.role === "alias" ||
            candidate.role === "related_entity" ||
            existing.role === "director" ||
            existing.role === "alias" ||
            existing.role === "related_entity";

          let matchReason: ConflictMatch["matchReason"] = "fuzzy";
          if (exact) matchReason = "exact";
          else if (normalizedExact) matchReason = "normalized_exact";
          else if (isSecondaryEntity) matchReason = "director_or_alias";

          matches.push({
            matchedPartyId: existing.id,
            matchedMatterRef: existing.matterReference,
            matchedRole: existing.role,
            matchedName: existingName,
            inputName,
            similarityScore: Number(similarity.toFixed(3)),
            matchReason,
          });
        }
      }
    }
  }

  matches.sort((a, b) => b.similarityScore - a.similarityScore);

  let riskScore: ConflictScreeningResult["riskScore"] = "low";
  if (matches.some((m) => m.similarityScore >= HIGH_RISK_THRESHOLD)) {
    riskScore = "high";
  } else if (matches.length > 0) {
    riskScore = "medium";
  }

  return {
    // Never auto-clear conflicts: manual review by an advocate is always required.
    status: matches.length > 0 ? "potential_match" : "pending",
    riskScore,
    matches: matches.slice(0, 25),
    requiresManualClearance: true,
  };
}
