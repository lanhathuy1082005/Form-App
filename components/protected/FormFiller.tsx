"use client";

import { useState, useTransition } from "react";
import { submitResponse } from "@/actions/responses";

type Option = { id: number; value: string; type: string };

type Field = {
  id: number;
  label: string;
  type: "text" | "number" | "date" | "color" | "select";
  required: boolean;
  position: number;
  options: Option[];
};

type Props = {
  form: { id: number; title: string; description?: string | null };
  fields: Field[];
  role: string;
};

const today = new Date().toISOString().split("T")[0];

export default function FormFiller({ form, fields, role }: Props) {
  const [isPending, startTransition] = useTransition();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isAdmin = role === "admin";

  const setAnswer = (fieldId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [String(fieldId)]: value }));
    // Clear the error for this field as the user edits
    setErrors((prev) => ({ ...prev, [String(fieldId)]: "" }));
  };

  const handleSubmit = () => {
    setErrors({});
    startTransition(async () => {
      const result = await submitResponse(form.id, answers);
      if (result?.errors) {
        setErrors(result.errors);
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Admin preview banner */}
      {isAdmin && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-2.5">
          Admin preview — users will see and fill out this form.
        </div>
      )}

      {fields.length === 0 && (
        <p className="text-sm text-gray-500">This form has no fields yet.</p>
      )}

      {/* Fields */}
      {fields.map((field) => {
        const value = answers[String(field.id)] ?? "";
        const fieldError = errors[String(field.id)];

        return (
          <div key={field.id} className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">
              {field.label}
              {field.required && (
                <span className="text-red-500 ml-1" aria-label="required">
                  *
                </span>
              )}
            </label>

            {field.type === "text" && (
              <input
                type="text"
                value={value}
                onChange={(e) => setAnswer(field.id, e.target.value)}
                disabled={isAdmin}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              />
            )}

            {field.type === "number" && (
              <input
                type="number"
                min={0}
                max={100}
                value={value}
                onChange={(e) => setAnswer(field.id, e.target.value)}
                disabled={isAdmin}
                placeholder="0 – 100"
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              />
            )}

            {field.type === "date" && (
              <input
                type="date"
                min={today}
                value={value}
                onChange={(e) => setAnswer(field.id, e.target.value)}
                disabled={isAdmin}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              />
            )}

            {field.type === "color" && (
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={value || "#000000"}
                  onChange={(e) => setAnswer(field.id, e.target.value)}
                  disabled={isAdmin}
                  className="h-10 w-16 rounded border border-gray-300 cursor-pointer p-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <span className="text-sm font-mono text-gray-600">
                  {value || "#000000"}
                </span>
              </div>
            )}

            {field.type === "select" && (
              <select
                value={value}
                onChange={(e) => setAnswer(field.id, e.target.value)}
                disabled={isAdmin}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              >
                <option value="">Select an option…</option>
                {field.options.map((opt) => (
                  <option key={opt.id} value={opt.value}>
                    {opt.value}
                  </option>
                ))}
              </select>
            )}

            {fieldError && (
              <p className="text-xs text-red-600">{fieldError}</p>
            )}
          </div>
        );
      })}

      {/* Form-level error (e.g. DB failure) */}
      {errors._form && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {errors._form}
        </p>
      )}

      {/* Submit — only for users, only when there are fields */}
      {!isAdmin && fields.length > 0 && (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isPending}
          className="self-start bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {isPending ? "Submitting…" : "Submit"}
        </button>
      )}
    </div>
  );
}