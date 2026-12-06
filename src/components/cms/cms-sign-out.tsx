"use client";

import { useRouter } from "next/navigation";
import { cmsAuthClient } from "@/lib/cms-auth-client";
import { Button } from "@/components/ui/button";

export function CmsSignOut() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await cmsAuthClient.signOut();
        router.push("/cms/sign-in");
        router.refresh();
      }}
    >
      Sign out
    </Button>
  );
}
