"use client";

import { useState, useTransition } from "react";
import { updateForm } from "@/actions/forms";

type FieldType = "text" | "number" | "date" | "color" | "select";

type OptionInput = {
  localId: string;
  value: string;
};

// dbId is present for fields that already exist in the DB
type FieldInput = {
  localId: string;
  dbId?: number;
  label: string;
  type: FieldType;
  required: boolean;
  options: OptionInput[];
};

type Props = {
  formId: number;
  initial: {
    title: string;
    description: string;
    status: "draft" | "published";
    fields: {
      id: number;
      label: string;
      type: FieldType;
      required: boolean;
      position: number;
      options: { id: number; value: string; type: string }[];
    }[];
  };
};

const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Text",
  number: "Number (0–100)",
  date: "Date",
  color: "Color (HEX)",
  select: "Select",
};

let _counter = 0;
const uid = () => `local-${++_counter}`;

function toFieldInput(f: Props["initial"]["fields"][number]): FieldInput {
  return {
    localId: uid(),
    dbId: f.id,
    label: f.label,
    type: f.type,
    required: f.required,
    options: f.options.map((o) => ({ localId: uid(), value: o.value })),
  };
}

export default function FormEditor({ formId, initial }: Props) {
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description ?? "");
  const [status, setStatus] = useState<"draft" | "published">(initial.status);
  const [fields, setFields] = useState<FieldInput[]>(
    [...initial.fields]
      .sort((a, b) => a.position - b.position)
      .map(toFieldInput)
  );
  const [error, setError] = useState<string | null>(null);

  // ── Field mutations ──────────────────────────────────────────────────────

  const addField = () =>
    setFields((prev) => [
      ...prev,
      { localId: uid(), label: "", type: "text", required: false, options: [] },
    ]);

  const removeField = (localId: string) =>
    setFields((prev) => prev.filter((f) => f.localId !== localId));

  const updateField = (
    localId: string,
    patch: Partial<Omit<FieldInput, "localId" | "dbId">>
  ) =>
    setFields((prev) =>
      prev.map((f) => (f.localId === localId ? { ...f, ...patch } : f))
    );

  const moveField = (index: number, dir: -1 | 1) =>
    setFields((prev) => {
      const next = [...prev];
      const swap = index + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[index], next[swap]] = [next[swap], next[index]];
      return next;
    });

  // ── Option mutations ─────────────────────────────────────────────────────

  const addOption = (fieldLocalId: string) =>
    setFields((prev) =>
      prev.map((f) =>
        f.localId === fieldLocalId
          ? { ...f, options: [...f.options, { localId: uid(), value: "" }] }
          : f
      )
    );

  const updateOption = (fieldLocalId: string, optLocalId: string, value: string) =>
    setFields((prev) =>
      prev.map((f) =>
        f.localId === fieldLocalId
          ? {
              ...f,
              options: f.options.map((o) =>
                o.localId === optLocalId ? { ...o, value } : o
              ),
            }
          : f
      )
    );

  const removeOption = (fieldLocalId: string, optLocalId: string) =>
    setFields((prev) =>
      prev.map((f) =>
        f.localId === fieldLocalId
          ? { ...f, options: f.options.filter((o) => o.localId !== optLocalId) }
          : f
      )
    );

  // ── Validation + submit ──────────────────────────────────────────────────

  const handleSubmit = () => {
    setError(null);

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    for (const field of fields) {
      if (!field.label.trim()) {
        setError("All fields must have a label.");
        return;
      }
      if (field.type === "select" && field.options.length === 0) {
        setError(`Select field "${field.label}" needs at least one option.`);
        return;
      }
      for (const opt of field.options) {
        if (!opt.value.trim()) {
          setError(`All options in "${field.label}" must have a value.`);
          return;
        }
      }
    }

    startTransition(async () => {
      const result = await updateForm(formId, {
        title: title.trim(),
        description: description.trim(),
        status,
        fields: fields.map((f, i) => ({
          dbId: f.dbId,
          label: f.label.trim(),
          type: f.type,
          position: i + 1,
          required: f.required,
          options: f.options.map((o) => ({
            value: o.value.trim(),
            type: "text",
          })),
        })),
      });

      if (result?.error) {
        setError(result.error);
      }
    });
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6 max-w-2xl">

      {/* ── Form metadata ── */}
      <section className="flex flex-col gap-4 border border-gray-200 rounded-lg p-5">
        <h2 className="font-semibold text-base">Form details</h2>

        <label className="flex flex-col gap-1 text-sm">
          Title <span className="text-red-500 inline">*</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 resize-none"
          />
        </label>

        <div className="flex items-center gap-3 text-sm">
          <span>Status</span>
          <button
            type="button"
            onClick={() =>
              setStatus((s) => (s === "draft" ? "published" : "draft"))
            }
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 ${
              status === "published" ? "bg-gray-800" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                status === "published" ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
          <span className="text-gray-500">
            {status === "published" ? "Published" : "Draft"}
          </span>
        </div>
      </section>

      {/* ── Fields ── */}
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold text-base">Fields</h2>

        {fields.length === 0 && (
          <p className="text-sm text-gray-500">No fields. Add one below.</p>
        )}

        {fields.map((field, index) => (
          <div
            key={field.localId}
            className="border border-gray-200 rounded-lg p-4 flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 w-5 shrink-0 text-center">
                {index + 1}
              </span>

              <input
                type="text"
                value={field.label}
                onChange={(e) =>
                  updateField(field.localId, { label: e.target.value })
                }
                placeholder="Field label"
                className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
              />

              <select
                value={field.type}
                onChange={(e) =>
                  updateField(field.localId, {
                    type: e.target.value as FieldType,
                    options: [],
                  })
                }
                className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
              >
                {(Object.keys(FIELD_TYPE_LABELS) as FieldType[]).map((t) => (
                  <option key={t} value={t}>
                    {FIELD_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1 text-xs text-gray-600 shrink-0">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) =>
                    updateField(field.localId, { required: e.target.checked })
                  }
                  className="accent-gray-800"
                />
                Required
              </label>

              <button
                type="button"
                onClick={() => moveField(index, -1)}
                disabled={index === 0}
                className="text-gray-400 hover:text-gray-700 disabled:opacity-20 text-sm px-1"
                title="Move up"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => moveField(index, 1)}
                disabled={index === fields.length - 1}
                className="text-gray-400 hover:text-gray-700 disabled:opacity-20 text-sm px-1"
                title="Move down"
              >
                ↓
              </button>

              <button
                type="button"
                onClick={() => removeField(field.localId)}
                className="text-red-400 hover:text-red-600 text-sm px-1"
                title="Remove field"
              >
                ✕
              </button>
            </div>

            {/* Options — select fields only */}
            {field.type === "select" && (
              <div className="flex flex-col gap-2 pl-7">
                <span className="text-xs text-gray-500">Options</span>

                {field.options.map((opt) => (
                  <div key={opt.localId} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt.value}
                      onChange={(e) =>
                        updateOption(field.localId, opt.localId, e.target.value)
                      }
                      placeholder="Option value"
                      className="flex-1 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-gray-400"
                    />
                    <button
                      type="button"
                      onClick={() => removeOption(field.localId, opt.localId)}
                      className="text-red-400 hover:text-red-600 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addOption(field.localId)}
                  className="self-start text-xs text-gray-500 hover:text-gray-800 underline"
                >
                  + Add option
                </button>
              </div>
            )}

            {/* Badge for existing fields */}
            {field.dbId && (
              <span className="self-start text-xs text-gray-400 bg-gray-100 rounded px-1.5 py-0.5">
                existing field
              </span>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={addField}
          className="self-start border border-dashed border-gray-300 rounded-lg px-4 py-2 text-sm text-gray-500 hover:border-gray-500 hover:text-gray-700 transition-colors"
        >
          + Add field
        </button>
      </section>

      {/* ── Error + Submit ── */}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isPending}
          className="bg-gray-900 text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}