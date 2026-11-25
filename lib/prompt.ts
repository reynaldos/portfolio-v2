// The command registry behind the prompt strip. Pages add their commands in an effect and remove them on cleanup.
export type Reply = string | string[] | void;
export type Command = { help: string; run: (arg: string) => Reply; args?: () => string[] };

const CMDS = new Map<string, Command>();

// a page command may shadow a global one; the global comes back when the page goes
export function register(name: string, cmd: Command) {
  const prev = CMDS.get(name);
  CMDS.set(name, cmd);
  return () => {
    if (CMDS.get(name) !== cmd) return;
    if (prev) CMDS.set(name, prev);
    else CMDS.delete(name);
  };
}

export const names = () => [...CMDS.keys()].sort();
export const help = () => names().map((n) => `${n.padEnd(8)} ${CMDS.get(n)!.help}`);

// edit distance, for "did you mean"
function dist(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export function closest(name: string) {
  let best: string | undefined;
  let d = 3;
  for (const n of CMDS.keys()) {
    const k = dist(name, n);
    if (k < d) [best, d] = [n, k];
  }
  return best;
}

export function run(line: string): Reply {
  const text = line.trim();
  if (!text) return;
  const i = text.indexOf(" ");
  const name = (i < 0 ? text : text.slice(0, i)).toLowerCase();
  const arg = i < 0 ? "" : text.slice(i + 1).trim();
  const cmd = CMDS.get(name);
  if (!cmd) {
    const near = closest(name);
    return `not found: ${name}. ${near ? `did you mean ${near}?` : "type help."}`;
  }
  try {
    return cmd.run(arg);
  } catch (err) {
    console.error(err);
    return `error in ${name}`;
  }
}

// Tab: the completed line, and the choices when more than one fits
export function complete(line: string): { line: string; options: string[] } {
  const i = line.indexOf(" ");
  const head = i < 0 ? line.toLowerCase() : line.slice(0, i).toLowerCase();
  const pool = i < 0 ? names() : (CMDS.get(head)?.args?.() ?? []);
  const part = (i < 0 ? head : line.slice(i + 1)).toLowerCase();
  const hits = pool.filter((p) => p.toLowerCase().startsWith(part));
  if (hits.length !== 1) {
    // fill the shared start of all choices
    let common = hits[0] ?? part;
    for (const h of hits) while (!h.toLowerCase().startsWith(common.toLowerCase())) common = common.slice(0, -1);
    const filled = common.length > part.length ? common : part;
    return { line: i < 0 ? filled : `${head} ${filled}`, options: hits };
  }
  return { line: i < 0 ? `${hits[0]} ` : `${head} ${hits[0]}`, options: [] };
}
