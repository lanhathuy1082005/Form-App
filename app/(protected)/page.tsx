import { createClient } from "@/utils/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user?.id)
    .single();

  const role = profile?.role === "admin" ? "admin" : "user";
  const displayName = user?.email ?? "there";

  return (
    <section className="protected-home">
      <div className="home-card">
        <p className="home-subtitle">Hello, {role === "admin" ? "admin" : "user"}.</p>
        <h1 className="home-title">Welcome back, {displayName}.</h1>
      </div>
    </section>
  );
}
