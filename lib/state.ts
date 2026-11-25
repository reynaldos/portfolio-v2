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
  dispatchEvent(new Event("rs-idea"));
}

// pages that show the idea listen here (a useSyncExternalStore subscribe)
export function onIdea(cb: () => void) {
  addEventListener("rs-idea", cb);
  return () => removeEventListener("rs-idea", cb);
}
