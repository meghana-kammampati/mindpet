import { HeartHandshake, PhoneCall, ExternalLink } from "lucide-react";
import type { CrisisResource } from "../types";

const DEFAULT_RESOURCES: CrisisResource[] = [
  {
    name: "988 Suicide & Crisis Lifeline (US & Canada)",
    action: "Call or text 988 (24/7, free & confidential)",
    url: "https://988lifeline.org",
  },
  {
    name: "Crisis Text Line",
    action: "Text HOME to 741741 to connect with a crisis counselor",
    url: "https://www.crisistextline.org",
  },
  {
    name: "iCall & Vandrevala Foundation (India)",
    action: "iCall: 9152987821 | Vandrevala Foundation: 1860-2662-345",
    url: "https://icallhelpline.org",
  },
];

export function SafetyBanner({
  resources,
}: {
  resources?: CrisisResource[];
}) {
  const list = resources && resources.length > 0 ? resources : DEFAULT_RESOURCES;

  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-rose-300 bg-rose-50/95 p-5 shadow-md text-rose-950"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
          <HeartHandshake className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-2">
          <h3 className="text-base font-bold text-rose-900">
            You don&apos;t have to go through this alone — real support is here right now
          </h3>
          <p className="text-sm text-rose-800">
            MindPet&apos;s Safety Guard noticed signs of heavy distress. Please reach out to a
            free, confidential crisis counselor or someone you trust:
          </p>
          <div className="grid gap-2 sm:grid-cols-3 pt-1">
            {list.map((res) => (
              <a
                key={res.name}
                href={res.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col justify-between rounded-xl border border-rose-200 bg-white p-3 transition hover:border-rose-400 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-1 text-xs font-bold text-rose-900">
                  <span className="flex items-center gap-1.5">
                    <PhoneCall className="h-3.5 w-3.5 text-rose-600" />
                    {res.name}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </div>
                <p className="mt-1 text-xs text-rose-700">{res.action}</p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
