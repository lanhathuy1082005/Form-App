import Link from "next/link";
import SignupForm from "@/components/auth/SignupForm";

export default function SignUpPage() {
  return (
    <main className="auth-page">
      <h1>Sign Up</h1>
      <SignupForm />
      <p className="auth-switch">
        Already have an account? <Link href="/login">Log in</Link>.
      </p>
    </main>
  );
}

