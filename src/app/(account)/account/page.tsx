import Link from "next/link";
import { requireSession } from "@/server/auth/session";

export default async function AccountPage() {
  const session = await requireSession();

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-16">
      <h1 className="text-3xl font-semibold">Account</h1>
      <p className="text-muted-foreground">
        Signed in as {session.user.name} ({session.user.email}).
      </p>
      <div className="flex gap-4 text-sm">
        <Link
          href="/two-factor/enroll"
          className="underline underline-offset-4"
        >
          Two-factor settings
        </Link>
        <Link href="/cms/sign-in" className="underline underline-offset-4">
          CMS sign in
        </Link>
      </div>
    </main>
  );
}
