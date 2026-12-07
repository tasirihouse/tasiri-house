"use client";

import { useActionState } from "react";
import type { CategoryFormState } from "@/app/(cms)/cms/categories/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function CategoryCreateForm({
  action,
}: {
  action: (
    previous: CategoryFormState,
    formData: FormData,
  ) => Promise<CategoryFormState>;
}) {
  const [state, formAction, pending] = useActionState<
    CategoryFormState,
    FormData
  >(action, null);

  return (
    <form
      action={formAction}
      className="grid gap-3 sm:grid-cols-[1.2fr_1fr_auto] sm:items-end"
    >
      <Field>
        <FieldLabel htmlFor="label">Label</FieldLabel>
        <Input
          id="label"
          name="label"
          required
          placeholder="True Crime"
          maxLength={60}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="key">Key</FieldLabel>
        <Input id="key" name="key" placeholder="TRUE_CRIME" maxLength={40} />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </Button>
      {state?.error ? (
        <FieldError className="sm:col-span-3">{state.error}</FieldError>
      ) : null}
    </form>
  );
}
