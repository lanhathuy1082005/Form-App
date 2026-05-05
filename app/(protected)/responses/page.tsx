import { createClient } from "@/utils/supabase/server";
import ResponseCard from "@/components/protected/ResponseCard";

type ResponseRow = {
  id: number;
  submitted_by: string;
  forms: { id: number; title: string | null } | null;
  answers: {
    id: number;
    value: string | null;
    type: string;
    fields: { label: string; type: string } | null;
  }[];
};

export default async function ResponsesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: responses, error }] = await Promise.all([
    supabase.from("users").select("role").eq("id", user?.id).single(),
    supabase
      .from("responses")
      .select(
        `
        id,
        submitted_by,
        forms (id, title),
        answers (
          id,
          value,
          type,
          fields (label, type)
        )
      `
      )
      .order("id", { ascending: false })
      .returns<ResponseRow[]>(),
  ]);

  const role = profile?.role ?? "user";

  return (
    <section className="protected-page">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Responses</h1>
        <p className="text-sm text-gray-500 mt-1">
          {role === "admin"
            ? "All form submissions from all users."
            : "Your past form submissions."}
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2 mb-4">
          Failed to load responses: {error.message}
        </p>
      )}

      {!error && responses?.length === 0 && (
        <p className="text-sm text-gray-500">No submissions yet.</p>
      )}

      <div className="flex flex-col gap-3 max-w-2xl">
        {responses?.map((response) => (
          <ResponseCard
            key={response.id}
            response={response}
            role={role}
            currentUserId={user!.id}
          />
        ))}
      </div>
    </section>
  );
}