import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, User, Mail, Lock, Heart, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [petName, setPetName] = useState("Mochi");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register({ name, email, password, petName });
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-3xl p-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 font-bold text-lg text-[#1E1B4B]">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] to-[#38BDF8] text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          MindPet
        </Link>

        <h1 className="text-2xl font-extrabold text-[#1E1B4B]">Create your MindPet space</h1>
        <p className="mt-1 text-sm text-slate-600">
          Your entries stay strictly private and encrypted to your account.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Your Name
            </label>
            <div className="relative mt-1.5">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Maya"
                className="w-full rounded-xl border border-purple-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Email
            </label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-xl border border-purple-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Password (min 6 chars)
            </label>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full rounded-xl border border-purple-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Name Your Virtual Pet
            </label>
            <div className="relative mt-1.5">
              <Heart className="absolute left-3.5 top-3 h-4 w-4 text-purple-400" />
              <input
                type="text"
                maxLength={24}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="Mochi"
                className="w-full rounded-xl border border-purple-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? "Creating your space..." : "Create Account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#9333EA] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
