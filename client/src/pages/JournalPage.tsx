import React, { useEffect, useState } from "react";
import {
  BookLock,
  Plus,
  Pencil,
  Trash2,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  X,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { SafetyBanner } from "../components/SafetyBanner";
import type { AiPipelineResult, CrisisResource, JournalEntry, Pet } from "../types";

const MOOD_TAGS = ["Happy", "Calm", "Neutral", "Sad", "Anxious", "Stressed", "Grateful", "Overwhelmed"];

export function JournalPage() {
  const { setPet } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [moodTag, setMoodTag] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<JournalEntry | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pipeline, setPipeline] = useState<AiPipelineResult | null>(null);
  const [crisisResources, setCrisisResources] = useState<CrisisResource[]>([]);

  const loadEntries = async () => {
    try {
      const res = await apiRequest<{ entries: JournalEntry[] }>("/api/journal");
      setEntries(res.entries);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadEntries();
  }, []);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setMoodTag("");
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    setPipeline(null);
    setCrisisResources([]);
    try {
      if (editingId) {
        const res = await apiRequest<{
          entry: JournalEntry;
          pipeline: AiPipelineResult;
          crisisResources: CrisisResource[];
        }>(`/api/journal/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({ title, content, moodTag: moodTag || null }),
        });
        setPipeline(res.pipeline);
        setCrisisResources(res.crisisResources || []);
        if (viewing?.id === editingId) setViewing(res.entry);
      } else {
        const res = await apiRequest<{
          entry: JournalEntry;
          pet: Pet;
          pipeline: AiPipelineResult;
          crisisResources: CrisisResource[];
        }>("/api/journal", {
          method: "POST",
          body: JSON.stringify({ title, content, moodTag: moodTag || null }),
        });
        setPet(res.pet);
        setPipeline(res.pipeline);
        setCrisisResources(res.crisisResources || []);
        setViewing(res.entry);
      }
      resetForm();
      await loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save entry.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setMoodTag(entry.moodTag || "");
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/journal/${id}`, { method: "DELETE" });
      if (viewing?.id === id) setViewing(null);
      if (editingId === id) resetForm();
      await loadEntries();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
            Private Encrypted Journal
          </h1>
          <p className="text-sm text-slate-600">
            Distraction-free reflection encrypted at rest with AES-256-GCM.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          AES-256-GCM Encrypted
        </span>
      </div>

      {crisisResources.length > 0 && <SafetyBanner resources={crisisResources} />}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Editor */}
        <form
          onSubmit={handleSave}
          className="glass-card rounded-2xl p-6 space-y-4 lg:col-span-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E1B4B] flex items-center gap-2">
              <BookLock className="h-4 w-4 text-[#A855F7]" />
              {editingId ? "Edit Journal Entry" : "New Entry"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <X className="h-3.5 w-3.5" />
                Cancel edit
              </button>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Entry title (optional)"
            className="w-full rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm font-semibold outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
          />

          <div className="flex flex-wrap gap-1.5">
            {MOOD_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setMoodTag(moodTag === tag ? "" : tag)}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                  moodTag === tag
                    ? "border-[#A855F7] bg-[#A855F7] text-white"
                    : "border-purple-200 bg-white text-slate-600 hover:bg-[#F3E8FF]/60"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <textarea
            rows={8}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write freely. Everything here is encrypted for your eyes only..."
            className="w-full rounded-2xl border border-purple-200 bg-white p-4 text-sm leading-relaxed outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            {editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {submitting
              ? "Encrypting & Saving..."
              : editingId
              ? "Save Changes"
              : "Encrypt & Save (+25 XP)"}
          </button>

          {pipeline && (
            <div className="rounded-2xl border border-purple-200 bg-[#F3E8FF]/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-800">
                <Sparkles className="h-4 w-4" />
                AI Reflection Pipeline
              </div>
              {pipeline.ranAi ? (
                <div className="space-y-1.5 text-xs sm:text-sm text-[#1E1B4B]">
                  {pipeline.sentiment && (
                    <p>
                      <span className="font-bold">Mood Analyser:</span> {pipeline.sentiment} —{" "}
                      {pipeline.patterns}
                    </p>
                  )}
                  {pipeline.tip && (
                    <p className="rounded-xl bg-white p-3 border border-purple-100">
                      <span className="font-bold text-[#9333EA]">CBT Coach Tip: </span>
                      {pipeline.tip}
                    </p>
                  )}
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-amber-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {pipeline.aiStatus?.message || pipeline.aiStatus?.skippedReason}
                </p>
              )}
            </div>
          )}
        </form>

        {/* Entries List + Reader */}
        <div className="glass-card rounded-2xl p-6 space-y-4 lg:col-span-2">
          <h2 className="text-base font-bold text-[#1E1B4B]">
            Your Entries ({entries.length})
          </h2>

          {viewing && (
            <div className="rounded-2xl border border-purple-200 bg-white p-4 space-y-2 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-[#1E1B4B]">
                    {viewing.title || "Untitled Entry"}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {new Date(viewing.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setViewing(null)}
                  className="text-xs text-slate-400 hover:text-slate-700"
                >
                  Close
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{viewing.content}</p>
              {viewing.aiTip && (
                <p className="rounded-xl bg-[#F3E8FF]/60 p-2.5 text-xs text-purple-900">
                  <span className="font-bold">AI Coach: </span>
                  {viewing.aiTip}
                </p>
              )}
            </div>
          )}

          {entries.length === 0 ? (
            <p className="text-sm text-slate-500">
              No journal entries yet. Your encrypted reflections will appear here.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => setViewing(entry)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    viewing?.id === entry.id
                      ? "border-[#A855F7] bg-[#F3E8FF]/60"
                      : "border-purple-100 bg-white hover:border-purple-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1E1B4B]">
                        {entry.title || "Untitled Entry"}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(entry.createdAt).toLocaleDateString()}{" "}
                        {entry.moodTag ? `· ${entry.moodTag}` : ""}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{entry.content}</p>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => startEdit(entry)}
                        aria-label="Edit entry"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-purple-50 hover:text-purple-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        aria-label="Delete entry"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
