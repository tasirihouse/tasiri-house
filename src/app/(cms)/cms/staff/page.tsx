import { redirect } from "next/navigation";

export const instant = false;

export default function CmsStaffRedirect() {
  redirect("/cms/roles");
}
