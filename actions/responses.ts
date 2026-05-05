"use server";

import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export async function submitResponse(
  formId: number,
  rawAnswers: Record<string, string>
): Promise<{ errors: Record<string, string> } | void> {
  const supabase = await createClient();

  // Fetch fields + options fresh from DB — never trust client-sent field definitions
  const { data: fields, error: fieldsError } = await supabase
    .from("fields")
    .select("*, options(*)")
    .eq("form_id", formId);

  if (fieldsError || !fields) {
    return { errors: { _form: "Could not load form fields." } };
  }

  // ── Server-side validation ────────────────────────────────────────────────
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const value = rawAnswers[String(field.id)] ?? "";

    if (field.required && !value.trim()) {
      errors[String(field.id)] = "This field is required.";
      continue;
    }

    if (!value.trim()) continue; // optional + empty = fine

    switch (field.type) {
      case "number": {
        const n = parseFloat(value);
        if (isNaN(n) || n < 0 || n > 100) {
          errors[String(field.id)] = "Must be a number between 0 and 100.";
        }
        break;
      }
      case "date": {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const d = new Date(value);
        if (isNaN(d.getTime()) || d < today) {
          errors[String(field.id)] = "Date cannot be in the past.";
        }
        break;
      }
      case "color": {
        if (!/^#[0-9A-Fa-f]{6}$/.test(value)) {
          errors[String(field.id)] = "Must be a valid HEX color (#RRGGBB).";
        }
        break;
      }
      case "select": {
        const valid = (field.options ?? []).map((o: { value: string }) => o.value);
        if (!valid.includes(value)) {
          errors[String(field.id)] = "Invalid selection.";
        }
        break;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  // ── Insert response envelope ──────────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: response, error: responseError } = await supabase
    .from("responses")
    .insert({ form_id: formId, submitted_by: user!.id })
    .select("id")
    .single();

  if (responseError || !response) {
    return { errors: { _form: responseError?.message ?? "Failed to create submission." } };
  }

  // ── Insert one answer row per field ───────────────────────────────────────
  const answerRows = fields.map((field: { id: number; type: string }) => ({
    response_id: response.id,
    field_id: field.id,
    value: rawAnswers[String(field.id)] ?? "",
    type: field.type,
  }));

  const { error: answersError } = await supabase
    .from("answers")
    .insert(answerRows);

  if (answersError) {
    return { errors: { _form: answersError.message } };
  }

  redirect("/forms");
}