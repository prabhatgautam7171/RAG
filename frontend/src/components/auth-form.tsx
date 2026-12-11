
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest, setAuthToken } from "@/lib/api";

type AuthMode = "login" | "register";

interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface AuthFormProps {
  mode: AuthMode;
}

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();

  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister
        ? "/auth/register"
        : "/auth/login";

      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await apiRequest<AuthResponse>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!response.success || !response.token) {
        throw new Error(response.message || "Authentication failed.");
      }

      setAuthToken(response.token);
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (

    <div className="w-full max-w-md">
      {/* BRAND */}
      <div className="mb-10">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 text-4xl font-mono font-bold  text-white"
        >

          RAG
        </Link>

        <div className="mt-10 flex flex-col items-center justify-center gap-2 text-center">


          <h1 className="text-3xl font-semibold tracking-tight text-white">
            {isRegister ? "Create your account." : "Welcome back."}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {isRegister
              ? "Build your personal knowledge workspace and start exploring documents with AI."
              : "Sign in to access your knowledge base and continue your research."}
          </p>
        </div>
      </div>

      {/* FORM */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {isRegister && (
          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-xs font-medium text-slate-300"
            >
              Full name
            </label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              autoComplete="name"
              placeholder="Your name"
              className="w-full rounded-lg border border-white/[0.09] bg-[#111720] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/[0.08]"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-xs font-medium text-slate-300"
          >
            Email address
          </label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="w-full rounded-lg border border-white/[0.09] bg-[#111720] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/[0.08]"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-xs font-medium text-slate-300"
          >
            Password
          </label>

          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={
              isRegister ? "new-password" : "current-password"
            }
            placeholder="Enter your password"
            className="w-full rounded-lg border border-white/[0.09] bg-[#111720] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/[0.08]"
          />
          {isRegister && (
            <p className="mt-2 text-[10px] text-slate-500">
              Minimum 8 characters.
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-xs text-red-300"
          >
            <span className="mr-2 font-semibold">ERROR</span>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 py-3.5 text-xs font-semibold tracking-wide text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "PLEASE WAIT..."
            : isRegister
              ? "CREATE ACCOUNT"
              : "SIGN IN "}

          {!loading && <span aria-hidden="true">→</span>}
        </button>
      </form>

      {/* FOOTER */}
      <div className="mt-7 border-t border-white/[0.07] pt-6">
        <p className="text-center text-xs text-slate-500">
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}{" "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-semibold text-blue-400 transition hover:text-blue-300"
          >
            {isRegister ? "Sign in" : "Create account"}
          </Link>
        </p>



      </div>
    </div>

  );
}
