"use client";

import { useActionState } from "react";
import { inviteStaffAction } from "@/app/(cms)/cms/staff/actions";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function StaffInviteForm({
  roles,
}: {
  roles: { key: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(inviteStaffAction, null);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <FieldGroup className="contents">
        <Field>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input id="name" name="name" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" name="email" type="email" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="roleKey">Role</FieldLabel>
          <select
            id="roleKey"
            name="roleKey"
            className="border-input bg-background h-8 w-full rounded-lg border px-2 text-sm"
            defaultValue={roles[0]?.key}
          >
            {roles.map((role) => (
              <option key={role.key} value={role.key}>
                {role.name}
              </option>
            ))}
          </select>
        </Field>
        <Field>
          <FieldLabel htmlFor="scope">Station</FieldLabel>
          <select
            id="scope"
            name="scope"
            className="border-input bg-background h-8 w-full rounded-lg border px-2 text-sm"
            defaultValue="all"
          >
            <option value="all">Entire platform</option>
            <option value="eko">EKO TV</option>
            <option value="city">The City TV</option>
          </select>
          <FieldError>{state?.error}</FieldError>
        </Field>
      </FieldGroup>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send invite"}
        </Button>
        {state?.ok ? (
          <p className="text-muted-foreground mt-2 text-sm">
            Invite sent. Check that inbox for the email from Tasiri House.
          </p>
        ) : null}
      </div>
    </form>
  );
}
