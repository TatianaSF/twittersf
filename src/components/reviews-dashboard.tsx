import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Clock3,
  Database,
  ExternalLink,
  ListChecks,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { markPostRepliedAction } from "@/app/reviews/actions";
import type {
  ReviewDashboardAction,
  ReviewDashboardData,
  ReviewDashboardPost,
  ReviewStatusFilter,
} from "@/lib/repository";

const filters: Array<{
  href: string;
  label: string;
  value: ReviewStatusFilter;
}> = [
  { href: "/reviews", label: "All", value: "all" },
  { href: "/reviews?status=slack_notified", label: "Waiting", value: "slack_notified" },
  { href: "/reviews?status=replied", label: "Done", value: "replied" },
  { href: "/reviews?status=skipped", label: "Skipped", value: "skipped" },
  { href: "/reviews?status=received", label: "Received", value: "received" },
];

export function ReviewsDashboard({ data }: { data: ReviewDashboardData }) {
  const selectedPost = data.posts[0] ?? null;
  const selectedActions = selectedPost
    ? data.actions.filter((action) => action.postId === selectedPost.id)
    : [];

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex flex-col gap-5 border-b border-zinc-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-cyan-200">
                <ListChecks aria-hidden="true" size={20} />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-400">TwitterSF</p>
                <h1 className="text-3xl font-semibold tracking-normal text-zinc-50 sm:text-4xl">
                  TwitterSF Reviews
                </h1>
              </div>
            </div>
            <p className="max-w-2xl text-base leading-7 text-zinc-400">
              Internal review console for recent X posts, Slack delivery status, and the action
              trail left by human reviewers. Manual reply only.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              className="inline-flex h-10 items-center rounded-md border border-zinc-700 px-4 font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-zinc-50"
              href="/status"
            >
              Status
            </Link>
            <Link
              className="inline-flex h-10 items-center rounded-md border border-cyan-400/40 bg-cyan-400/10 px-4 font-medium text-cyan-200"
              href="/reviews"
            >
              Reviews
            </Link>
          </nav>
        </header>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard
            icon={Database}
            label="Total posts"
            tone="cyan"
            value={String(data.counts.totalPosts)}
          />
          <MetricCard
            icon={Clock3}
            label="Waiting review"
            tone="amber"
            value={String(data.counts.waitingReview)}
          />
          <MetricCard
            icon={CheckCircle2}
            label="Done"
            tone="emerald"
            value={String(data.counts.repliedPosts)}
          />
          <MetricCard
            icon={CheckCircle2}
            label="Skipped"
            tone="zinc"
            value={String(data.counts.skippedPosts)}
          />
          <MetricCard
            icon={Bell}
            label="Slack sent"
            tone="zinc"
            value={String(data.counts.slackNotified)}
          />
        </section>

        {data.status === "database_unconfigured" ? (
          <EmptyState
            title="Database is not configured"
            body="Connect DATABASE_URL to see recent posts, Slack notifications, and review actions."
          />
        ) : (
          <section className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
            <div className="rounded-lg border border-zinc-800 bg-zinc-950">
              <div className="flex flex-col gap-4 border-b border-zinc-800 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-zinc-50">Recent posts</h2>
                  <p className="mt-1 text-sm text-zinc-500">Newest webhook events first.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {filters.map((filter) => (
                    <Link
                      className={
                        data.filter === filter.value
                          ? "inline-flex h-9 items-center rounded-md border border-cyan-400/35 bg-cyan-400/10 px-3 text-sm font-medium text-cyan-200"
                          : "inline-flex h-9 items-center rounded-md border border-zinc-800 px-3 text-sm font-medium text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-100"
                      }
                      href={filter.href}
                      key={filter.value}
                    >
                      {filter.label}
                    </Link>
                  ))}
                </div>
              </div>

              {data.posts.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    body="No posts match this filter yet. Send a mock X post or wait for the next webhook event."
                    title="No review items"
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs font-medium uppercase tracking-normal text-zinc-500">
                        <th className="px-4 py-3">Post</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Author</th>
                        <th className="px-4 py-3">Received</th>
                        <th className="px-4 py-3 text-right">Link</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.posts.map((post, index) => (
                        <tr
                          className={
                            index === 0
                              ? "border-b border-zinc-800 bg-cyan-400/[0.04]"
                              : "border-b border-zinc-800"
                          }
                          key={post.id}
                        >
                          <td className="max-w-[360px] px-4 py-4">
                            <p className="line-clamp-2 text-sm font-medium leading-6 text-zinc-100">
                              {post.text}
                            </p>
                            <p className="mt-2 font-mono text-xs text-zinc-500">
                              {post.xPostId}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge status={post.processingStatus} />
                          </td>
                          <td className="px-4 py-4">
                            <p className="text-sm font-medium text-zinc-200">
                              {post.author.displayName}
                            </p>
                            <p className="mt-1 font-mono text-xs text-zinc-500">
                              @{post.author.username}
                            </p>
                          </td>
                          <td className="px-4 py-4 font-mono text-xs text-zinc-500">
                            {formatShortDate(post.receivedAt)}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <a
                              className="inline-flex size-9 items-center justify-center rounded-md border border-zinc-700 text-zinc-300 transition hover:border-cyan-400/50 hover:text-cyan-200"
                              href={post.postUrl}
                              rel="noreferrer"
                              target="_blank"
                              title="Open in X"
                            >
                              <ArrowUpRight aria-hidden="true" size={17} />
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <aside className="flex flex-col gap-4">
              {selectedPost ? (
                <>
                  <PostDetail post={selectedPost} />
                  <AuditTrail actions={selectedActions} />
                </>
              ) : (
                <EmptyState
                  body="When posts arrive, the newest matching item will appear here with its action history."
                  title="Nothing selected"
                />
              )}
            </aside>
          </section>
        )}
      </div>
    </main>
  );
}

function MetricCard({
  icon: Icon,
  label,
  tone,
  value,
}: {
  icon: typeof Database;
  label: string;
  tone: "amber" | "cyan" | "emerald" | "zinc";
  value: string;
}) {
  const toneClass =
    tone === "cyan"
      ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-200"
      : tone === "amber"
        ? "border-amber-400/25 bg-amber-400/10 text-amber-200"
        : tone === "emerald"
          ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
          : "border-zinc-700 bg-zinc-900 text-zinc-300";

  return (
    <div className="grid grid-cols-[auto_1fr] gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
      <div className={`flex size-10 items-center justify-center rounded-lg border ${toneClass}`}>
        <Icon aria-hidden="true" size={19} />
      </div>
      <div>
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        <p className="mt-1 font-mono text-2xl text-zinc-50">{value}</p>
      </div>
    </div>
  );
}

function PostDetail({ post }: { post: ReviewDashboardPost }) {
  const terminal = isTerminalStatus(post.processingStatus);

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">Selected post</h2>
          <p className="mt-1 text-sm text-zinc-500">Newest item in the current filter.</p>
        </div>
        <StatusBadge status={post.processingStatus} />
      </div>

      <div className="space-y-5">
        <div>
          <p className="text-sm font-medium text-zinc-500">Author</p>
          <p className="mt-1 text-base font-semibold text-zinc-100">{post.author.displayName}</p>
          <p className="mt-1 font-mono text-xs text-zinc-500">@{post.author.username}</p>
        </div>

        <blockquote className="border-l-2 border-cyan-400/50 pl-4 text-base leading-7 text-zinc-100">
          {post.text}
        </blockquote>

        <div className="grid gap-3 sm:grid-cols-2">
          <InfoTile label="Received" value={formatShortDate(post.receivedAt)} />
          <InfoTile label="Updated" value={formatShortDate(post.updatedAt)} />
          <InfoTile label="Post ID" value={post.xPostId} />
          <InfoTile label="Slack" value={formatSlackDelivery(post)} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <a
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-cyan-400/45 bg-cyan-400/10 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/15"
            href={post.postUrl}
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink aria-hidden="true" size={17} />
            Open in X
          </a>
          {terminal ? (
            <div className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-zinc-700 bg-zinc-900 text-sm font-semibold text-zinc-400">
              <CheckCircle2 aria-hidden="true" size={17} />
              {getTerminalLabel(post.processingStatus)}
            </div>
          ) : (
            <form action={markPostRepliedAction}>
              <input name="postId" type="hidden" value={post.id} />
              <input name="xPostId" type="hidden" value={post.xPostId} />
              <button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-emerald-400/45 bg-emerald-400/10 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15">
                <CheckCircle2 aria-hidden="true" size={17} />
                Mark replied
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

function AuditTrail({ actions }: { actions: ReviewDashboardAction[] }) {
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">Audit trail</h2>
          <p className="mt-1 text-sm text-zinc-500">Recent actions for the selected post.</p>
        </div>
        <MessageSquare aria-hidden="true" className="text-cyan-300" size={20} />
      </div>

      {actions.length === 0 ? (
        <p className="rounded-md bg-zinc-900 px-3 py-3 text-sm text-zinc-500">
          No actions have been recorded for this post yet.
        </p>
      ) : (
        <ol className="space-y-3">
          {actions.map((action) => (
            <li className="grid grid-cols-[auto_1fr] gap-3" key={action.id}>
              <div className="mt-1 size-2 rounded-full bg-cyan-300" />
              <div className="min-w-0 rounded-md bg-zinc-900 px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm text-zinc-100">{action.actionType}</p>
                  <time className="font-mono text-xs text-zinc-500">
                    {formatShortDate(action.createdAt)}
                  </time>
                </div>
                <p className="mt-1 text-sm text-zinc-500">source: {action.source}</p>
                <p className="mt-2 break-words font-mono text-xs leading-5 text-zinc-500">
                  {formatMetadata(action.metadata)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.replace(/_/g, " ");
  const className =
    status === "replied"
      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
      : status === "skipped"
        ? "border-zinc-700 bg-zinc-900 text-zinc-300"
      : status === "slack_notified"
        ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
        : "border-zinc-700 bg-zinc-900 text-zinc-300";

  return (
    <span className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-medium ${className}`}>
      {normalized}
    </span>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md bg-zinc-900 px-3 py-3">
      <p className="text-xs font-medium uppercase tracking-normal text-zinc-500">{label}</p>
      <p className="mt-2 truncate font-mono text-xs text-zinc-200">{value}</p>
    </div>
  );
}

function EmptyState({ body, title }: { body: string; title: string }) {
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-950 p-6">
      <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-400">
        <ShieldCheck aria-hidden="true" size={20} />
      </div>
      <h2 className="text-lg font-semibold text-zinc-50">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">{body}</p>
    </section>
  );
}

function formatShortDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatSlackDelivery(post: ReviewDashboardPost): string {
  if (!post.slackChannelId || !post.slackMessageTs) {
    return "not sent";
  }

  return `${post.slackChannelId} / ${post.slackMessageTs}`;
}

function formatMetadata(metadata: Record<string, unknown>): string {
  const entries = Object.entries(metadata).filter(([, value]) => value !== undefined);

  if (entries.length === 0) {
    return "{}";
  }

  return entries
    .slice(0, 4)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(" | ");
}

function isTerminalStatus(status: string): boolean {
  return status === "replied" || status === "skipped";
}

function getTerminalLabel(status: string): string {
  return status === "replied" ? "Reply recorded" : "Skipped";
}
