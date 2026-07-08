import {
  Bell,
  CheckCircle2,
  CircleAlert,
  Database,
  FlaskConical,
  KeyRound,
  MessageSquare,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import Link from "next/link";

import { getEnvironmentChecklist, getXApiMode } from "@/lib/env";

const productionRequired = new Set([
  "DATABASE_URL",
  "X_WEBHOOK_SECRET",
  "SLACK_BOT_TOKEN",
  "SLACK_SIGNING_SECRET",
  "SLACK_CHANNEL_ID",
  "REVIEWS_BASIC_AUTH_USERNAME",
  "REVIEWS_BASIC_AUTH_PASSWORD",
]);

const endpoints = [
  {
    label: "X webhook",
    path: "/api/webhooks/x",
    method: "GET / POST",
    icon: Webhook,
    tone: "cyan",
  },
  {
    label: "Mock X post",
    path: "/api/mock/x-post",
    method: "GET / POST",
    icon: FlaskConical,
    tone: "amber",
  },
  {
    label: "Slack actions",
    path: "/api/slack/interactions",
    method: "POST",
    icon: MessageSquare,
    tone: "emerald",
  },
];

const workflow = [
  "Receive post.create",
  "Verify webhook",
  "Persist in Neon",
  "Ignore duplicates",
  "Notify Slack",
  "Human opens X",
  "Manual reply only",
  "Mark review done",
];

export function StatusDashboard() {
  const checks = getEnvironmentChecklist();
  const configuredRequired = checks.filter(
    (check) => productionRequired.has(check.name) && check.configured,
  ).length;
  const requiredTotal = productionRequired.size;
  const mode = getXApiMode();

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex flex-col gap-5 border-b border-zinc-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-cyan-200">
                <Bell aria-hidden="true" size={20} />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400">TwitterSF</p>
                <h1 className="text-3xl font-semibold tracking-normal text-zinc-50 sm:text-4xl">
                  X to Slack review loop
                </h1>
              </div>
            </div>
            <p className="max-w-2xl text-base leading-7 text-zinc-400">
              A small compliant service for monitoring selected authors on X and routing new posts
              to Slack for human review. This MVP intentionally does not generate reply drafts and
              never publishes to X automatically.
            </p>
          </div>

          <div className="grid min-w-64 grid-cols-2 gap-3 rounded-lg border border-zinc-800 bg-zinc-950 p-3">
            <StatusMetric label="Mode" value={mode} />
            <StatusMetric label="Prod env" value={`${configuredRequired}/${requiredTotal}`} />
          </div>
        </header>

        <nav className="flex flex-wrap gap-2 text-sm">
          <Link
            className="inline-flex h-10 items-center rounded-md border border-zinc-700 bg-zinc-900 px-4 font-medium text-zinc-200"
            href="/status"
          >
            Status
          </Link>
          <Link
            className="inline-flex h-10 items-center rounded-md border border-zinc-700 px-4 font-medium text-zinc-400 transition hover:border-cyan-400/50 hover:text-cyan-200"
            href="/reviews"
          >
            Reviews
          </Link>
        </nav>

        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-zinc-50">Workflow</h2>
                <p className="text-sm text-zinc-500">Current product path without OpenAI replies.</p>
              </div>
              <ShieldCheck aria-hidden="true" className="text-emerald-300" size={22} />
            </div>

            <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {workflow.map((item, index) => (
                <li
                  className="min-h-24 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4"
                  key={item}
                >
                  <span className="font-mono text-xs text-zinc-500">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="mt-3 text-sm font-medium leading-5 text-zinc-100">{item}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-zinc-50">Persistence</h2>
                <p className="text-sm text-zinc-500">Neon is the runtime source of truth.</p>
              </div>
              <Database aria-hidden="true" className="text-amber-300" size={22} />
            </div>

            <div className="space-y-3 text-sm text-zinc-300">
              <Capability status="ready" text="Authors and posts schema prepared" />
              <Capability status="ready" text="Unique X Post ID prevents duplicate notifications" />
              <Capability status="ready" text="Actions table records received, Slack, open, skip, and manual reply events" />
              <Capability status="paused" text="Reply draft generation is intentionally disabled" />
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          {endpoints.map((endpoint) => (
            <EndpointCard key={endpoint.path} {...endpoint} />
          ))}
        </section>

        <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-zinc-50">Environment checklist</h2>
              <p className="text-sm text-zinc-500">Only names are shown here. Secret values stay server-side.</p>
            </div>
            <div className="font-mono text-sm text-zinc-400">
              {checks.filter((check) => check.configured).length}/{checks.length} configured
            </div>
          </div>

          <div className="grid gap-2 md:grid-cols-2">
            {checks.map((check) => {
              const required = productionRequired.has(check.name);

              return (
                <div
                  className="grid grid-cols-[1fr_auto] gap-4 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4"
                  key={check.name}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-sm text-zinc-100">{check.name}</code>
                      {required ? (
                        <span className="rounded-md border border-cyan-400/25 px-2 py-0.5 text-xs text-cyan-200">
                          production
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-5 text-zinc-500">{check.requiredFor}</p>
                  </div>
                  {check.configured ? (
                    <CheckCircle2 aria-label="Configured" className="text-emerald-300" size={20} />
                  ) : (
                    <CircleAlert aria-label="Missing" className="text-amber-300" size={20} />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

function StatusMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-zinc-900 px-3 py-3">
      <p className="text-xs font-medium uppercase tracking-normal text-zinc-500">{label}</p>
      <p className="mt-2 font-mono text-lg text-zinc-50">{value}</p>
    </div>
  );
}

function Capability({ status, text }: { status: "ready" | "paused"; text: string }) {
  return (
    <div className="flex gap-3 rounded-md bg-zinc-900 px-3 py-3">
      {status === "ready" ? (
        <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-300" size={18} />
      ) : (
        <KeyRound aria-hidden="true" className="mt-0.5 shrink-0 text-zinc-500" size={18} />
      )}
      <span>{text}</span>
    </div>
  );
}

function EndpointCard({
  icon: Icon,
  label,
  method,
  path,
  tone,
}: {
  icon: typeof Webhook;
  label: string;
  method: string;
  path: string;
  tone: string;
}) {
  const toneClass =
    tone === "cyan"
      ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-200"
      : tone === "amber"
        ? "border-amber-400/25 bg-amber-400/10 text-amber-200"
        : "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
      <div className={`mb-5 flex size-10 items-center justify-center rounded-lg border ${toneClass}`}>
        <Icon aria-hidden="true" size={20} />
      </div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-50">{label}</h2>
          <p className="mt-2 font-mono text-sm text-zinc-400">{path}</p>
        </div>
        <span className="rounded-md border border-zinc-700 px-2 py-1 font-mono text-xs text-zinc-400">
          {method}
        </span>
      </div>
    </div>
  );
}
