import React, { useEffect, useRef, useState } from "react";
import {
  MessageCircleHeart,
  Plus,
  Send,
  Trash2,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { ApiError, apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { SafetyBanner } from "../components/SafetyBanner";
import type { ChatMessage, Conversation, CrisisResource, Pet } from "../types";

export function CompanionPage() {
  const { user, setPet } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [includeMoodContext, setIncludeMoodContext] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [aiError, setAiError] = useState("");
  const [crisisResources, setCrisisResources] = useState<CrisisResource[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async (selectFirst = true) => {
    try {
      const res = await apiRequest<{ conversations: Conversation[] }>(
        "/api/companion/conversations"
      );
      setConversations(res.conversations);
      if (selectFirst && res.conversations.length > 0 && !activeId) {
        setActiveId(res.conversations[0].id);
        setIncludeMoodContext(res.conversations[0].includeMoodContext);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadMessages = async (convId: string) => {
    try {
      const res = await apiRequest<{ conversation: Conversation; messages: ChatMessage[] }>(
        `/api/companion/conversations/${convId}/messages`
      );
      setMessages(res.messages);
      setIncludeMoodContext(res.conversation.includeMoodContext);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadConversations(true);
  }, []);

  useEffect(() => {
    if (activeId) {
      loadMessages(activeId);
    } else {
      setMessages([]);
    }
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleNewConversation = async () => {
    try {
      const res = await apiRequest<{ conversation: Conversation }>(
        "/api/companion/conversations",
        {
          method: "POST",
          body: JSON.stringify({ title: "New Conversation", includeMoodContext }),
        }
      );
      setConversations((prev) => [res.conversation, ...prev]);
      setActiveId(res.conversation.id);
      setMessages([]);
      setAiError("");
      setCrisisResources([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await apiRequest(`/api/companion/conversations/${id}`, { method: "DELETE" });
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeId === id) {
        setActiveId(remaining[0]?.id || null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleMoodContext = async () => {
    const next = !includeMoodContext;
    setIncludeMoodContext(next);
    if (activeId) {
      await apiRequest(`/api/companion/conversations/${activeId}`, {
        method: "PATCH",
        body: JSON.stringify({ includeMoodContext: next }),
      }).catch(() => {});
    }
  };

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setAiError("");
    setSending(true);

    let targetId = activeId;
    try {
      if (!targetId) {
        const created = await apiRequest<{ conversation: Conversation }>(
          "/api/companion/conversations",
          {
            method: "POST",
            body: JSON.stringify({ title: "New Conversation", includeMoodContext }),
          }
        );
        targetId = created.conversation.id;
        setActiveId(targetId);
      }

      const optimisticUser: ChatMessage = {
        id: `temp-${Date.now()}`,
        conversationId: targetId,
        role: "user",
        content: trimmed,
        safetyTriggered: false,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUser]);
      setInput("");

      const res = await apiRequest<{
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
        safetyTriggered: boolean;
        crisisResources: CrisisResource[];
        pet: Pet;
      }>(`/api/companion/conversations/${targetId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: trimmed, includeMoodContext }),
      });

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.userMessage,
        res.assistantMessage,
      ]);
      if (res.pet) setPet(res.pet);
      if (res.safetyTriggered) {
        setCrisisResources(res.crisisResources || []);
      }
      await loadConversations(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setAiError(err.message);
        const resources = (err.data?.crisisResources as CrisisResource[]) || [];
        if (resources.length > 0) setCrisisResources(resources);
      } else {
        setAiError("Failed to send message.");
      }
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
            AI Companion
          </h1>
          <p className="text-sm text-slate-600">
            Chat with MindPet anytime—protected by Safety Guard on every message.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1B4B]">
          <input
            type="checkbox"
            checked={includeMoodContext}
            onChange={handleToggleMoodContext}
            className="h-4 w-4 accent-[#A855F7]"
          />
          Reference recent mood trends
        </label>
      </div>

      {crisisResources.length > 0 && <SafetyBanner resources={crisisResources} />}

      {aiError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Gemini AI unavailable (503)</p>
            <p className="text-xs mt-0.5">{aiError}</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-4">
        {/* Conversation History Sidebar */}
        <div className="glass-card rounded-2xl p-4 flex flex-col gap-3 lg:h-[600px]">
          <button
            type="button"
            onClick={handleNewConversation}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            New Conversation
          </button>

          <div className="flex-1 space-y-1.5 overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="p-2 text-xs text-slate-500">
                Start a conversation to see your chat history here.
              </p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition ${
                    activeId === c.id
                      ? "bg-[#F3E8FF] font-bold text-[#1E1B4B]"
                      : "text-slate-600 hover:bg-white/80"
                  }`}
                >
                  <span className="truncate">{c.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteConversation(c.id);
                    }}
                    className="rounded p-1 text-slate-400 hover:text-rose-600"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:col-span-3 h-[600px]">
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {messages.length === 0 && !sending ? (
              <div className="flex h-full flex-col items-center justify-center text-center p-6">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3E8FF] text-[#A855F7] mb-3">
                  <MessageCircleHeart className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-bold text-[#1E1B4B]">
                  Hey {user?.name}, what&apos;s on your mind?
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Talk about exam stress, sleep struggles, friendship drama, or anything you&apos;d
                  like to unpack together.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-[#A855F7] to-[#9333EA] text-white"
                        : "bg-white border border-purple-100 text-[#1E1B4B] shadow-xs"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <span className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#9333EA]">
                        <Sparkles className="h-3 w-3" />
                        MindPet Companion
                      </span>
                    )}
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-white border border-purple-100 px-4 py-3 text-xs font-medium text-purple-700 flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#A855F7] animate-bounce" />
                    <span className="h-2 w-2 rounded-full bg-[#A855F7] animate-bounce [animation-delay:120ms]" />
                    <span className="h-2 w-2 rounded-full bg-[#A855F7] animate-bounce [animation-delay:240ms]" />
                  </span>
                  MindPet is thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="mt-3 flex items-end gap-2 border-t border-purple-100 pt-3">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Press Enter to send, Shift+Enter for new line)"
              className="flex-1 resize-none rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-purple-200"
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#9333EA] px-4 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
