import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  Code2,
  Database,
  ShieldCheck,
  UsersRound,
  Webhook,
} from "lucide-react";
import Link from "next/link";

const workflow = [
  "X sends a post.create event",
  "TwitterSF verifies the webhook",
  "The post is stored in Neon",
  "Slack gets a review message",
  "A human opens X and replies manually",
  "The review is marked done",
];

const features = [
  {
    title: "Webhook-ready",
    body: "Receive real-time X post events through a Vercel Route Handler with raw-body signature checks ready for production.",
    icon: Webhook,
  },
  {
    title: "Neon-backed",
    body: "Store authors, posts, and review actions in PostgreSQL. A unique X Post ID prevents duplicate Slack notifications.",
    icon: Database,
  },
  {
    title: "Human approval",
    body: "Every post goes to Slack for review. The MVP never auto-publishes replies to X.",
    icon: UsersRound,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#05080a] text-white">
      <header className="border-b border-white/10">
        <nav className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-5 py-5 sm:px-8 lg:px-10">
          <Link href="/" className="text-2xl font-semibold tracking-normal text-white">
            TwitterSF
          </Link>
          <div className="hidden items-center gap-8 text-sm text-zinc-300 md:flex">
            <a className="transition hover:text-white" href="#workflow">
              Workflow
            </a>
            <a className="transition hover:text-white" href="#webhook">
              Webhook
            </a>
            <a className="transition hover:text-white" href="#security">
              Security
            </a>
            <Link className="transition hover:text-white" href="/reviews">
              Reviews
            </Link>
            <a className="transition hover:text-white" href="https://github.com/TatianaSF/twittersf">
              GitHub
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Link
              className="hidden rounded-md border border-white/20 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/40 hover:text-white sm:inline-flex"
              href="/status"
            >
              Status
            </Link>
            <Link
              className="hidden rounded-md border border-white/20 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-white/40 hover:text-white sm:inline-flex"
              href="/reviews"
            >
              Reviews
            </Link>
            <Link
              className="rounded-md bg-cyan-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-cyan-300"
              href="/api/mock/x-post"
            >
              View demo
            </Link>
          </div>
        </nav>
      </header>

      <section className="mx-auto grid w-full max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:px-10 lg:py-24">
        <div className="flex flex-col justify-center">
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.02] tracking-normal text-white sm:text-6xl lg:text-7xl">
            Review X posts in Slack before you reply
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-zinc-300">
            A small compliant webhook service for monitoring selected X authors, storing new posts
            in Neon, and sending a Slack review message with a direct link back to X. The internal
            review dashboard is protected before live operations.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex h-12 items-center justify-center rounded-md bg-cyan-400 px-6 text-base font-semibold text-zinc-950 transition hover:bg-cyan-300"
              href="/api/mock/x-post"
            >
              View demo webhook
            </Link>
            <a
              className="inline-flex h-12 items-center justify-center rounded-md border border-white/20 px-6 text-base font-semibold text-zinc-100 transition hover:border-white/40"
              href="#architecture"
            >
              Read architecture
            </a>
          </div>
          <div className="mt-8 flex items-center gap-3 text-amber-300">
            <ShieldCheck aria-hidden="true" size={22} />
            <span className="text-base font-medium">Never auto-publishes to X.</span>
          </div>
        </div>

        <div className="rounded-lg border border-white/15 bg-zinc-950 shadow-2xl shadow-cyan-950/20">
          <div className="grid min-h-[520px] lg:grid-cols-[190px_1fr]">
            <aside className="hidden border-r border-white/10 p-7 lg:block">
              <div className="mb-10 grid size-10 place-items-center rounded-md border border-cyan-400/30 bg-cyan-400/10 text-cyan-200">
                SF
              </div>
              <div className="space-y-3 text-zinc-400">
                <Channel active label="x-reviews" />
                <Channel label="general" />
                <Channel label="alerts" />
                <Channel label="random" />
              </div>
            </aside>

            <div className="flex flex-col justify-center p-5 sm:p-8">
              <div className="mb-6 flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-md border border-cyan-400/30 bg-cyan-400/10 text-lg font-semibold text-cyan-300">
                  SF
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold text-white">TwitterSF</h2>
                    <span className="rounded border border-white/15 px-1.5 py-0.5 text-xs font-medium text-zinc-400">
                      APP
                    </span>
                    <span className="text-sm text-zinc-500">10:42 AM</span>
                  </div>
                  <p className="mt-2 text-lg text-zinc-200">New post from @sf_engineer</p>
                </div>
              </div>

              <div className="rounded-lg border border-white/15 bg-[#0c1116] p-5">
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-black text-2xl text-white">
                    X
                  </div>
                  <div>
                    <p className="font-medium text-zinc-100">@sf_engineer</p>
                    <p className="text-sm text-zinc-500">May 7, 2026 at 10:41 AM UTC</p>
                  </div>
                </div>
                <p className="text-lg leading-8 text-zinc-100">
                  Ship small. Iterate fast. Keep users in the loop. Good products are built in
                  the open.
                </p>
                <p className="mt-6 break-all font-mono text-sm text-cyan-300">
                  https://x.com/sf_engineer/status/1932817394012345678
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-cyan-400/60 text-base font-semibold text-cyan-300">
                  <ArrowUpRight aria-hidden="true" size={20} />
                  Open in X
                </button>
                <button className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-emerald-400/60 text-base font-semibold text-emerald-300">
                  Done
                  <CheckCircle2 aria-hidden="true" size={20} />
                </button>
                <button className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/20 text-base font-semibold text-zinc-300 sm:col-span-2">
                  Skip
                  <ArrowUpRight aria-hidden="true" size={20} />
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 aria-hidden="true" className="text-emerald-300" size={18} />
                  Stored in Neon
                </span>
                <span>Author is monitored</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="architecture"
        className="border-y border-white/10 bg-[#070b0e] px-5 py-12 sm:px-8 lg:px-10"
      >
        <div className="mx-auto grid w-full max-w-7xl gap-8 lg:grid-cols-5" id="workflow">
          {workflow.map((step, index) => (
            <div className="flex gap-4" key={step}>
              <span className="font-mono text-sm text-cyan-300">{String(index + 1).padStart(2, "0")}</span>
              <p className="text-base font-medium leading-6 text-zinc-100">{step}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-5 px-5 py-14 sm:px-8 lg:grid-cols-3 lg:px-10">
        {features.map(({ body, icon: Icon, title }) => (
          <article className="rounded-lg border border-white/10 bg-zinc-950 p-6" id={title === "Webhook-ready" ? "webhook" : undefined} key={title}>
            <Icon aria-hidden="true" className="text-cyan-300" size={38} />
            <h2 className="mt-6 text-2xl font-semibold text-white">{title}</h2>
            <p className="mt-4 text-base leading-7 text-zinc-400">{body}</p>
          </article>
        ))}
      </section>

      <section id="security" className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 lg:px-10">
        <div className="rounded-lg border border-amber-300/25 bg-amber-300/10 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-4">
              <CircleDot aria-hidden="true" className="mt-1 shrink-0 text-amber-300" size={22} />
              <div>
                <h2 className="text-xl font-semibold text-white">MVP safety boundary</h2>
                <p className="mt-2 max-w-3xl text-base leading-7 text-zinc-300">
                  TwitterSF currently sends review notifications only. Reply generation is disabled,
                  and publishing a reply remains a manual action in X.
                </p>
              </div>
            </div>
            <a
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-white/20 px-4 text-sm font-semibold text-zinc-100 transition hover:border-white/40"
              href="https://github.com/TatianaSF/twittersf"
            >
              <Code2 aria-hidden="true" size={18} />
              GitHub repo
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

function Channel({ active = false, label }: { active?: boolean; label: string }) {
  return (
    <div
      className={
        active
          ? "rounded-md bg-white/10 px-4 py-3 font-medium text-zinc-100"
          : "px-4 py-3 text-zinc-500"
      }
    >
      <span className="mr-3 text-cyan-300">#</span>
      {label}
    </div>
  );
}
