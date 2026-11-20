// The visitor's idea, kept for this tab session. The hero writes it; work, contact and the footer read it later.
const KEY = "rs-idea";

export function getIdea(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setIdea(idea: string | null) {
  try {
    if (idea) sessionStorage.setItem(KEY, idea);
    else sessionStorage.removeItem(KEY);
  } catch {}
}
