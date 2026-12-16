import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { buildDeadEndsMarkdown } from "@/convex/deadEndsMarkdown";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Ban,
  Check,
  ClipboardCopy,
  CornerDownRight,
  Loader2,
  Plus,
} from "lucide-react";

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export default function DeadEnds() {
  const { isAuthenticated } = useAuth();
  const projects = useQuery(api.deadEnds.projects);
  const [selected, setSelected] = useState<string | null>(null);
  const entries = useQuery(
    api.deadEnds.list,
    selected ? { project: selected } : {},
  );
  const addDeadEnd = useMutation(api.deadEnds.add);

  const [projectInput, setProjectInput] = useState("");
  const [tried, setTried] = useState("");
  const [whyFailed, setWhyFailed] = useState("");
  const [fix, setFix] = useState("");
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const siteUrl =
    (import.meta.env.VITE_CONVEX_SITE_URL as string | undefined)?.replace(
      /\/$/,
      "",
    ) ?? "";
  const directUrl = `${siteUrl || "(Convex site URL)"}/deadends${
    selected ? `?project=${selected}` : ""
  }`;

  const choose = (project: string | null) => {
    setSelected(project);
    if (project) setProjectInput(project);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      const slug = await addDeadEnd({
        project: projectInput,
        tried,
        whyFailed,
        fix: fix.trim() || undefined,
      });
      setSelected(slug);
      setProjectInput(slug);
      setTried("");
      setWhyFailed("");
      setFix("");
      toast("Dead end recorded", {
        description: "Now the next person does not have to hit it.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "The dead end was not recorded.",
      );
    } finally {
      setPending(false);
    }
  };

  const copyMarkdown = async () => {
    if (!entries || entries.length === 0) return;
    const md = buildDeadEndsMarkdown(selected ?? "all projects", entries);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast("DEADENDS.md copied", {
        description: "Paste it at the root of your repo.",
      });
    } catch {
      toast.error("Could not copy. Select the text and copy it by hand.");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1080px] items-center justify-between gap-4 px-5">
          <Brand />
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="label hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
            >
              Blue Sky Meeting
            </Link>
            {!isAuthenticated && (
              <Button asChild size="sm" variant="outline">
                <Link to="/auth?returnTo=%2Fdead-ends">Sign in</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-[1080px] px-5 py-12 sm:py-16">
          <p className="label inline-flex items-center gap-2 text-muted-foreground">
            <Ban className="size-3.5" />
            A small tool that lives in this repo
          </p>
          <h1 className="display mt-3 text-5xl leading-[0.95] sm:text-7xl">
            Dead Ends
          </h1>
          <p className="mt-4 max-w-[40rem] text-[0.95rem] leading-7 text-muted-foreground">
            What we already tried, and why it failed. Every agent and every
            person reads this before proposing an approach. So the same dead
            end is only hit once.
          </p>
        </div>
      </section>

      <main className="mx-auto grid w-full max-w-[1080px] gap-8 px-5 py-10 lg:grid-cols-[340px_1fr]">
        <div className="flex flex-col gap-4">
          <section className="border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="label">Add a dead end</h2>
              <Plus className="size-4 text-muted-foreground" />
            </div>

            {isAuthenticated ? (
              <form onSubmit={submit} className="mt-4 flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="dead-end-project" className="label-sm text-muted-foreground">
                    Project
                  </Label>
                  <Input
                    id="dead-end-project"
                    value={projectInput}
                    onChange={(event) => setProjectInput(event.target.value)}
                    placeholder="my-repo"
                    maxLength={40}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="dead-end-tried" className="label-sm text-muted-foreground">
                    What was tried
                  </Label>
                  <Input
                    id="dead-end-tried"
                    value={tried}
                    onChange={(event) => setTried(event.target.value)}
                    placeholder="One approach, in one line"
                    maxLength={160}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="dead-end-why" className="label-sm text-muted-foreground">
                    Why it failed
                  </Label>
                  <Textarea
                    id="dead-end-why"
                    value={whyFailed}
                    onChange={(event) => setWhyFailed(event.target.value)}
                    placeholder="The evidence. The error. The thing that broke."
                    rows={3}
                    maxLength={500}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="dead-end-fix" className="label-sm text-muted-foreground">
                    Try instead <span className="normal-case">(optional)</span>
                  </Label>
                  <Input
                    id="dead-end-fix"
                    value={fix}
                    onChange={(event) => setFix(event.target.value)}
                    placeholder="The next direction, if you know one."
                    maxLength={240}
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  className="self-start"
                  disabled={
                    pending ||
                    slugify(projectInput).length < 2 ||
                    tried.trim().length < 4 ||
                    whyFailed.trim().length < 4
                  }
                >
                  {pending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                  Add it
                </Button>
              </form>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                <p className="text-[0.8125rem] leading-6 text-muted-foreground">
                  Reading is open to everyone. Adding takes a signed-in person,
                  so every dead end has a name on it.
                </p>
                <Button asChild size="sm" className="self-start">
                  <Link to="/auth?returnTo=%2Fdead-ends">Sign in to add</Link>
                </Button>
              </div>
            )}
          </section>

          <section className="border border-dashed border-border p-5">
            <p className="label text-muted-foreground">How it travels</p>
            <ol className="mt-3 flex flex-col gap-2.5 text-[0.78rem] leading-6 text-muted-foreground">
              <li>
                <span className="num mr-1.5 text-foreground">01</span>
                Copy the ledger as Markdown.
              </li>
              <li>
                <span className="num mr-1.5 text-foreground">02</span>
                Save it as DEADENDS.md at the root of your repo.
              </li>
              <li>
                <span className="num mr-1.5 text-foreground">03</span>
                Tell your agent: read DEADENDS.md before you start.
              </li>
            </ol>
            <p className="label-sm mt-4 text-muted-foreground">
              Or fetch it directly
            </p>
            <code className="mt-1.5 block break-all border border-border bg-secondary/40 px-2.5 py-2 font-mono text-[0.65rem] leading-4 text-foreground">
              {directUrl}
            </code>
          </section>
        </div>

        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-foreground pb-2">
            <div className="flex items-baseline gap-3">
              <span className="num text-[0.65rem] text-muted-foreground">
                {entries ? String(entries.length).padStart(2, "0") : "——"}
              </span>
              <h2 className="display text-2xl leading-none sm:text-3xl">
                The ledger
              </h2>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={copyMarkdown}
              disabled={!entries || entries.length === 0}
            >
              {copied ? (
                <Check className="size-3.5" />
              ) : (
                <ClipboardCopy className="size-3.5" />
              )}
              {copied ? "Copied" : "Copy DEADENDS.md"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => choose(null)}
              aria-pressed={selected === null}
              className={cn(
                "label border px-2.5 py-1.5 transition-colors",
                selected === null
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground/40",
              )}
            >
              All
            </button>
            {(projects ?? []).map((row) => (
              <button
                key={row.project}
                type="button"
                onClick={() => choose(row.project)}
                aria-pressed={selected === row.project}
                className={cn(
                  "label inline-flex items-center gap-1.5 border px-2.5 py-1.5 transition-colors",
                  selected === row.project
                    ? "border-foreground bg-secondary"
                    : "border-border text-muted-foreground hover:border-foreground/40",
                )}
              >
                {row.project}
                <span className="num opacity-60">{row.count}</span>
              </button>
            ))}
          </div>

          {entries === undefined ? (
            <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Reading the ledger…
            </div>
          ) : entries.length === 0 ? (
            <div className="border border-dashed border-border px-5 py-8">
              <p className="display text-2xl">Nothing here yet.</p>
              <p className="mt-2 max-w-[30rem] text-[0.8125rem] leading-6 text-muted-foreground">
                Good, or nobody wrote it down. Put the first dead end in on the
                left. The next person will thank you.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {entries.map((entry, index) => (
                <motion.article
                  key={entry._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(index, 5) * 0.04 }}
                  className="border border-border bg-card px-4 py-4 sm:px-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="label-sm border border-border px-1.5 py-0.5 text-muted-foreground">
                      {entry.project}
                    </span>
                    <span className="label-sm text-muted-foreground">
                      {entry.author}
                    </span>
                    <span className="label-sm ml-auto text-muted-foreground">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[1.02rem] font-semibold leading-snug tracking-tight">
                    {entry.tried}
                  </h3>
                  <p className="mt-2 text-[0.8125rem] leading-6 text-muted-foreground">
                    <span className="label-sm mr-2 text-foreground">
                      Why it failed
                    </span>
                    {entry.whyFailed}
                  </p>
                  {entry.fix && (
                    <p className="mt-2.5 border-l-2 border-highlight pl-3 text-[0.8125rem] leading-6">
                      <span className="label-sm mr-2 text-foreground">
                        Try instead
                      </span>
                      {entry.fix}
                    </p>
                  )}
                </motion.article>
              ))}
            </div>
          )}

          <p className="label-sm mt-1 flex items-start gap-1.5 leading-5 text-muted-foreground">
            <CornerDownRight className="mt-0.5 size-3 shrink-0" />
            Public to read. No room, no score, no meeting. One dead end is
            enough to start.
          </p>
        </section>
      </main>
    </div>
  );
}
