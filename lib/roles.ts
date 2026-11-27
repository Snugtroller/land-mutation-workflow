import type { Role, Status, MutationType } from "@prisma/client";

export const ROLE_LABEL: Record<Role, string> = {
  VA: "Village Accountant",
  RI: "Revenue Inspector",
  TAHSILDAR: "Tahsildar",
};

// The one workflow step each role is responsible for.
export const ROLE_STEP: Record<Role, Status> = {
  VA: "INTAKE",
  RI: "VERIFICATION",
  TAHSILDAR: "DECISION",
};

export const STATUS_LABEL: Record<Status, string> = {
  INTAKE: "Intake check",
  VERIFICATION: "Field verification",
  DECISION: "Decision",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const TYPE_LABEL: Record<MutationType, string> = {
  SALE: "Sale",
  INHERITANCE: "Inheritance",
  PARTITION: "Partition",
  GIFT: "Gift",
};
