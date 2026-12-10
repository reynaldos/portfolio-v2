"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { complete, help, register, run, type Reply } from "@/lib/prompt";
import { isView, nextView, getView, setView, VIEWS } from "@/lib/view";
import { BELT } from "@/components/site/belt";

type Props = { projects: { slug: string; title: string }[]; email: string; resume: string | null };

const PAGES = { home: "/", work: "/work", about: "/about", contact: "/contact" } as const;

// The command line at the bottom of the screen (hidden on phones)
export function Prompt({ projects, email, resume }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const history = useRef<string[]>([]);
  const back = useRef(0);
  const [out, setOut] = useState<Reply>();

  // global commands; pages add their own the same way
  useEffect(() => {
    const go = (href: string, say: string) => () => (router.push(href, { transitionTypes: BELT }), say);
    const hire = () => (router.push("/contact", { transitionTypes: BELT }), "[sudo] password for visitor: •••••• · ACCESS GRANTED. opening a work order.");
    const off = [
      register("help", { help: "list the commands", run: help }),
      ...Object.entries(PAGES).map(([n, href]) => register(n, { help: `go to ${n}`, run: go(href, `open ${n}`) })),
      register("ls", { help: "list the projects", run: () => projects.map((p, i) => `${String(i + 1).padStart(2, "0")}  ${p.slug.padEnd(18)} ${p.title}`) }),
      register("open", {
        help: "open a project: open <name>",
        args: () => projects.map((p) => p.slug),
        run: (a) => {
          const q = a.toLowerCase();
          const p = q && projects.find((x) => x.slug === q || x.slug.startsWith(q) || x.title.toLowerCase().startsWith(q));
          if (!p) return `open: ${projects.map((x) => x.slug).join(" · ")}`;
          router.push(`/work/${p.slug}`, { transitionTypes: BELT });
          return `open ${p.title}`;
        },
      }),
      register("view", {
        help: "view blueprint | paper | mat",
        args: () => Object.values(VIEWS).map((v) => v.toLowerCase()),
        run: (a) => {
          const v = a ? Object.keys(VIEWS).find((k) => VIEWS[k as keyof typeof VIEWS].toLowerCase() === a.toLowerCase()) : nextView(getView());
          if (!isView(v)) return "view: blueprint · paper · mat";
          setView(v);
          return `view: ${VIEWS[v].toLowerCase()}`;
        },
      }),
      register("resume", { help: "open the résumé", run: () => (resume ? (open(resume, "_blank", "noopener"), "résumé opened in a new tab") : "no résumé on file yet") }),
      register("email", {
        help: "copy the email address",
        run: () => {
          navigator.clipboard?.writeText(email).then(() => setOut(`COPIED · ${email}`), () => setOut(email));
          return email;
        },
      }),
      register("hire", { help: "send Rey a work order", run: hire }),
      // the work page takes this one over while it shows
      register("lever", { help: "pull the maintenance lever on the rack", run: () => (router.push("/work?lever=1", { transitionTypes: BELT }), "to the warehouse") }),
      register("sudo", { help: "try it", run: (a) => (/^hire( rey)?$/i.test(a) ? hire() : "nice try. this incident will be reported.") }),
      register("clear", { help: "clear the output", run: () => {} }),
    ];
    return () => off.forEach((f) => f());
  }, [router, projects, email, resume]);

  // "/" anywhere outside a field jumps to the prompt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      input.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (e.key === "Enter") {
      const line = el.value.trim();
      el.value = "";
      if (!line) return;
      history.current.push(line);
      back.current = 0;
      setOut(run(line));
    } else if (e.key === "Tab" && el.value) {
      e.preventDefault();
      const c = complete(el.value);
      el.value = c.line;
      if (c.options.length > 1) setOut(c.options.join(" · "));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const h = history.current;
      if (!h.length) return;
      e.preventDefault();
      back.current = Math.max(0, Math.min(h.length, back.current + (e.key === "ArrowUp" ? 1 : -1)));
      el.value = back.current ? h[h.length - back.current] : "";
    } else if (e.key === "Escape") {
      setOut(undefined);
    }
  };

  return (
    <div id="prompt" role="region" aria-label="Command line">
      <label htmlFor="cmd">rey@machine %</label>
      <Input id="cmd" ref={input} type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="type help" onKeyDown={onKeyDown} />
      <div role="status" aria-live="polite" className="out">
        {Array.isArray(out) ? (
          <pre className="pt flat panel">{out.join("\n")}</pre>
        ) : out ? (
          <span className="line">{out}</span>
        ) : null}
      </div>
    </div>
  );
}
