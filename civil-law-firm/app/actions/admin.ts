"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireStaffUser } from "@/lib/auth";
import {
  conflictDecisionSchema,
  limitationOverrideSchema,
  matterUpdateSchema,
} from "@/lib/schemas";
import {
  decideConflictCheck,
  overrideMatterLimitation,
  recalculateAllLimitations,
  updateMatterWorkflow,
} from "@/lib/store";
import { safeLogEvent } from "@/lib/security";

export interface AdminMutationResult {
  ok: boolean;
  error?: string;
}

const SAFE_ADMIN_ERROR_MESSAGES = new Set([
  "Matter not found or access denied",
  "Failed to reload matter",
  "Only partners can reassign matters.",
]);

function handleError(err: unknown, route: string): AdminMutationResult {
  if (err instanceof AuthError) {
    safeLogEvent("admin_auth_denied", { route, code: String(err.statusCode), status: err.statusCode });
    return { ok: false, error: err.message };
  }
  const msg = err instanceof Error ? err.message : "";
  safeLogEvent("admin_mutation_error", { route, code: "error", status: 400 });
  return {
    ok: false,
    error: SAFE_ADMIN_ERROR_MESSAGES.has(msg) ? msg : "Operation failed. Please try again.",
  };
}

export async function decideConflictAction(rawInput: unknown): Promise<AdminMutationResult> {
  try {
    const user = await requireStaffUser({ permission: "conflict:decide" });
    const parsed = conflictDecisionSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid conflict decision input." };
    }
    await decideConflictCheck(user, parsed.data.matterId, parsed.data.decision, parsed.data.notes);
    revalidatePath("/admin");
    revalidatePath(`/admin/matters/${parsed.data.matterId}`);
    return { ok: true };
  } catch (err) {
    return handleError(err, "decideConflictAction");
  }
}

export async function overrideLimitationAction(rawInput: unknown): Promise<AdminMutationResult> {
  try {
    const user = await requireStaffUser({ permission: "limitation:override" });
    const parsed = limitationOverrideSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid limitation override input." };
    }
    await overrideMatterLimitation(user, parsed.data.matterId, parsed.data.overrideDate, parsed.data.reason);
    revalidatePath("/admin");
    revalidatePath(`/admin/matters/${parsed.data.matterId}`);
    return { ok: true };
  } catch (err) {
    return handleError(err, "overrideLimitationAction");
  }
}

export async function updateMatterAction(rawInput: unknown): Promise<AdminMutationResult> {
  try {
    const user = await requireStaffUser({ permission: "matter:update" });
    const parsed = matterUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid matter update input." };
    }
    if (parsed.data.assignedTo !== undefined && user.role !== "partner") {
      return { ok: false, error: "Only partners can reassign matters." };
    }
    await updateMatterWorkflow(user, parsed.data);
    revalidatePath("/admin");
    revalidatePath(`/admin/matters/${parsed.data.matterId}`);
    return { ok: true };
  } catch (err) {
    return handleError(err, "updateMatterAction");
  }
}

export async function recalculateLimitationsAction(): Promise<
  AdminMutationResult & { summary?: { processed: number; manualReview: number; critical: number } }
> {
  try {
    await requireStaffUser({ permission: "limitation:override" });
    const summary = await recalculateAllLimitations();
    revalidatePath("/admin");
    return { ok: true, summary };
  } catch (err) {
    return handleError(err, "recalculateLimitationsAction");
  }
}
