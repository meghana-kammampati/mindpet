import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserCircle,
  ShieldCheck,
  Sparkles,
  LogOut,
  Save,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import type { Pet, User } from "../types";

export function ProfilePage() {
  const { user, pet, aiConfigured, setUser, setPet, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [petName, setPetName] = useState(pet?.name || "Mochi");
  const [aiConsent, setAiConsent] = useState(user?.aiConsent ?? true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await apiRequest<{ user: User; pet: Pet }>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, petName, aiConsent }),
      });
      setUser(res.user);
      setPet(res.pet);
      setMessage("Profile & preferences saved.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-600">
          Manage your account name, virtual pet name, and AI mood-analysis consent.
        </p>
      </div>

      <form onSubmit={handleSave} className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-purple-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3E8FF] text-[#A855F7]">
            <UserCircle className="h-7 w-7" />
          </div>
          <div>
            <p className="font-bold text-[#1E1B4B]">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">
            Display Name
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#A855F7]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">
            Virtual Pet Name
          </label>
          <input
            type="text"
            required
            maxLength={24}
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#A855F7]"
          />
        </div>

        <label className="flex items-start gap-3 rounded-2xl border border-purple-100 bg-white/90 p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={aiConsent}
            onChange={(e) => setAiConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#A855F7]"
          />
          <div>
            <span className="block text-sm font-bold text-[#1E1B4B]">
              Enable AI Mood Analysis &amp; Coaching Pipeline
            </span>
            <span className="block text-xs text-slate-500 mt-0.5">
              When enabled, mood check-ins and journal entries run through MindPet&apos;s
              3-step Gemini pipeline (Mood Analyser, Safety Guard, AI Coach). When off, entries
              still save encrypted with AES-256-GCM without AI calls.
            </span>
          </div>
        </label>

        <div className="rounded-2xl bg-[#E0F2FE]/60 border border-sky-200 p-4 text-xs text-sky-950 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-sky-700" />
            Privacy &amp; AI Status
          </p>
          <p>
            Journal entries &amp; companion messages are encrypted at rest per account. Gemini
            server key status:{" "}
            <span className="font-bold">
              {aiConfigured ? "Configured" : "Not set (add GEMINI_API_KEY in .env)"}
            </span>
          </p>
        </div>

        {message && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            {message}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </form>

      <div className="glass-card rounded-2xl p-5 flex items-center gap-3 text-xs text-slate-600">
        <Sparkles className="h-5 w-5 text-[#A855F7] shrink-0" />
        <span>
          MindPet is a supportive wellness companion, not a substitute for professional medical
          or clinical care.
        </span>
      </div>
    </div>
  );
}
