import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <h1>Login</h1>
      <LoginForm />
      <p className="auth-switch">
        New here? <Link href="/signup">Create an account</Link>.
      </p>
    </main>
  );
}

