"use server";

import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

type FieldType = "text" | "number" | "date" | "color" | "select";

type OptionPayload = { value: string; type: string };

type FieldPayload = {
  label: string;
  type: FieldType;
  position: number;
  required: boolean;
  options: OptionPayload[];
};

// Edit payload: fields carry an optional dbId to distinguish existing vs new
type EditFieldPayload = FieldPayload & { dbId?: number };

type CreateFormPayload = {
  title: string;
  description: string;
  status: "draft" | "published";
  fields: FieldPayload[];
};

type UpdateFormPayload = {
  title: string;
  description: string;
  status: "draft" | "published";
  fields: EditFieldPayload[];
};

// ── Create ────────────────────────────────────────────────────────────────────

export async function createForm(
  payload: CreateFormPayload
): Promise<{ error: string } | void> {
  const supabase = await createClient();

  const { data: last } = await supabase
    .from("forms")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const position = (last?.position ?? 0) + 1;

  const { error } = await supabase.rpc("create_form_with_fields", {
    form_data: { ...payload, position },
  });

  if (error) return { error: error.message };

  redirect("/forms");
}

// ── Update ────────────────────────────────────────────────────────────────────

export async function updateForm(
  formId: number,
  payload: UpdateFormPayload
): Promise<{ error: string } | void> {
  const supabase = await createClient();

  // 1. Update form metadata
  const { error: formError } = await supabase
    .from("forms")
    .update({
      title: payload.title,
      description: payload.description,
      status: payload.status,
    })
    .eq("id", formId);

  if (formError) return { error: formError.message };

  // 2. Determine which existing field IDs are being removed
  const { data: existingFields } = await supabase
    .from("fields")
    .select("id")
    .eq("form_id", formId);

  const existingIds: number[] = existingFields?.map((f) => f.id) ?? [];
  const keptIds = new Set(
    payload.fields.filter((f) => f.dbId).map((f) => f.dbId as number)
  );
  const toDelete = existingIds.filter((id) => !keptIds.has(id));

  // 3. Guard: refuse to delete fields that already have answers
  if (toDelete.length > 0) {
    const { data: linkedAnswers } = await supabase
      .from("answers")
      .select("id")
      .in("field_id", toDelete)
      .limit(1);

    if (linkedAnswers && linkedAnswers.length > 0) {
      return {
        error:
          "One or more removed fields already have responses and cannot be deleted.",
      };
    }

    // Safe to delete — options first (no cascade), then fields
    await supabase.from("options").delete().in("field_id", toDelete);
    await supabase.from("fields").delete().in("id", toDelete);
  }

  // 4. Update existing fields and replace their options
  const existingPayload = payload.fields.filter((f) => f.dbId);
  for (const field of existingPayload) {
    const { error: fieldError } = await supabase
      .from("fields")
      .update({
        label: field.label,
        type: field.type,
        position: field.position,
        required: field.required,
      })
      .eq("id", field.dbId!);

    if (fieldError) return { error: fieldError.message };

    // Full replace of options for this field
    await supabase.from("options").delete().eq("field_id", field.dbId!);
    if (field.options.length > 0) {
      const { error: optsError } = await supabase.from("options").insert(
        field.options.map((o) => ({
          field_id: field.dbId!,
          value: o.value,
          type: o.type,
        }))
      );
      if (optsError) return { error: optsError.message };
    }
  }

  // 5. Insert new fields (no dbId)
  const newPayload = payload.fields.filter((f) => !f.dbId);
  for (const field of newPayload) {
    const { data: newField, error: newFieldError } = await supabase
      .from("fields")
      .insert({
        form_id: formId,
        label: field.label,
        type: field.type,
        position: field.position,
        required: field.required,
      })
      .select("id")
      .single();

    if (newFieldError || !newField) return { error: newFieldError?.message ?? "Failed to insert field." };

    if (field.options.length > 0) {
      const { error: optsError } = await supabase.from("options").insert(
        field.options.map((o) => ({
          field_id: newField.id,
          value: o.value,
          type: o.type,
        }))
      );
      if (optsError) return { error: optsError.message };
    }
  }

  redirect(`/forms/${formId}`);
}