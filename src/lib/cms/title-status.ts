import type { PermissionKey } from "@/server/auth/permissions";

export const TITLE_STATUS_VALUES = [
  "DRAFT",
  "IN_REVIEW",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export type TitleStatusValue = (typeof TITLE_STATUS_VALUES)[number];

export function isTitleStatus(value: string): value is TitleStatusValue {
  return (TITLE_STATUS_VALUES as readonly string[]).includes(value);
}

/** Permission required to put a title into this status. */
export function permissionForStatus(status: TitleStatusValue): PermissionKey {
  if (status === "SCHEDULED" || status === "PUBLISHED") {
    return "content.publish";
  }
  if (status === "ARCHIVED") return "content.archive";
  return "content.update";
}

export function statusLabel(status: string) {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "IN_REVIEW":
      return "In review";
    case "SCHEDULED":
      return "Scheduled";
    case "PUBLISHED":
      return "Published";
    case "ARCHIVED":
      return "Archived";
    default:
      return status.toLowerCase();
  }
}
