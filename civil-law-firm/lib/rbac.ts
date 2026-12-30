import type { AuthenticatedUser, FirmRole, MatterStatus } from "./types";

export type FirmAction =
  | "matter:read_all"
  | "matter:read_assigned"
  | "matter:read_queue"
  | "matter:update"
  | "matter:assign"
  | "conflict:decide"
  | "limitation:override"
  | "booking:manage"
  | "audit:read"
  | "export:csv"
  | "grievance:manage"
  | "rule:approve";

const ROLE_PERMISSIONS: Record<FirmRole, ReadonlySet<FirmAction>> = {
  partner: new Set<FirmAction>([
    "matter:read_all",
    "matter:read_assigned",
    "matter:read_queue",
    "matter:update",
    "matter:assign",
    "conflict:decide",
    "limitation:override",
    "booking:manage",
    "audit:read",
    "export:csv",
    "grievance:manage",
    "rule:approve",
  ]),
  associate: new Set<FirmAction>([
    "matter:read_assigned",
    "matter:read_queue",
    "matter:update",
    "conflict:decide",
    "booking:manage",
  ]),
  clerk: new Set<FirmAction>([
    "matter:read_queue",
    "booking:manage",
  ]),
};

export function hasPermission(role: FirmRole, action: FirmAction): boolean {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}

export function canAccessMatterRecord(
  user: Pick<AuthenticatedUser, "id" | "role">,
  matter: { status: MatterStatus; assignedTo?: string | null }
): boolean {
  if (user.role === "partner") return true;
  if (user.role === "associate") {
    return (
      matter.assignedTo === user.id ||
      matter.status === "intake" ||
      matter.status === "conflict_review"
    );
  }
  // clerk: intake / conflict / initial review queue only — never assigned/filed/closed privileged records
  return (
    matter.status === "intake" ||
    matter.status === "conflict_review" ||
    matter.status === "under_review"
  );
}
