import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import FormEditor from "@/components/protected/FormEditor";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditFormPage({ params }: Props) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (isNaN(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: form }, { data: fields }] =
    await Promise.all([
      supabase.from("users").select("role").eq("id", user?.id).single(),
      supabase.from("forms").select("*").eq("id", id).single(),
      supabase
        .from("fields")
        .select("*, options(*)")
        .eq("form_id", id)
        .order("position"),
    ]);

  if (profile?.role !== "admin") redirect("/forms");
  if (!form) notFound();

  return (
    <section className="protected-page">
      <div className="mb-6">
        <Link
          href={`/forms/${id}`}
          className="text-sm text-gray-500 hover:text-gray-800 mb-4 inline-block"
        >
          ← Back to form
        </Link>
        <h1 className="text-2xl font-semibold">Edit form</h1>
        <p className="text-sm text-gray-500 mt-1">
          Changes to existing fields will not affect past responses.
        </p>
      </div>

      <FormEditor
        formId={id}
        initial={{
          title: form.title ?? "",
          description: form.description ?? "",
          status: form.status ?? "draft",
          fields: fields ?? [],
        }}
      />
    </section>
  );
}