"use client"

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

type FormCardProps = {
  form: {
    id: string;
    title?: string;
    description?: string;
  };
  role: string;
};

export default function FormCard({ form, role }: FormCardProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const supabase = createClient();

  const canEdit = role === "admin";
  const canDelete = role === "admin";

  const handleDelete = async () => {
    if (!confirm(`Delete form “${form.title ?? form.id}”?`)) {
      return;
    }

    setErrorMessage(null);
    setIsDeleting(true);

    const { error } = await supabase.from("forms").delete().eq("id", form.id);
    setIsDeleting(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    router.refresh();
  };

  return (
    <article className="form-card">
      <div className="form-card-header">
        <h2>{form.title ?? "Untitled form"}</h2>
        <p>{form.description ?? "No description provided."}</p>
      </div>

      <div className="form-card-actions">
        <Link href={`/forms/${form.id}`} className="form-card-button">
          View Form
        </Link>
        {canEdit ? (
          <Link href={`/forms/${form.id}/edit`} className="form-card-button secondary">
            Edit Form
          </Link>
        ) : null}
        {canDelete ? (
          <button
            type="button"
            className="form-card-button danger"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
        ) : null}
      </div>

      {errorMessage ? <p className="error">{errorMessage}</p> : null}
    </article>
  );
}