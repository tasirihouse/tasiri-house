import Link from "next/link";
import { CmsSignOut } from "@/components/cms/cms-sign-out";

export default function CmsNotAllowedPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">Not allowed</h1>
      <p className="text-muted-foreground">
        This CMS account does not have a role yet. Ask a platform admin to send
        a new invite.
      </p>
      <div className="flex items-center gap-4">
        <Link href="/" className="underline underline-offset-4">
          View site
        </Link>
        <CmsSignOut />
      </div>
    </div>
  );
}
