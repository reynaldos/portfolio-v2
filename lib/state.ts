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

// This visitor's last work order number (contact writes it; the booth shows LAST ORDER)
const ORDER = "rs-order";

export function getOrder(): string | null {
  try {
    return sessionStorage.getItem(ORDER);
  } catch {
    return null;
  }
}

export function setOrder(no: string) {
  try {
    sessionStorage.setItem(ORDER, no);
  } catch {}
  dispatchEvent(new Event(ORDER));
}

export function onOrder(cb: () => void) {
  addEventListener(ORDER, cb);
  return () => removeEventListener(ORDER, cb);
}

// The footer REPLAY on another page: it asks, goes home, and the hero takes the ask once
const REPLAY = "rs-replay";

export function askReplay() {
  try {
    sessionStorage.setItem(REPLAY, "1");
  } catch {}
}

export function takeReplay(): boolean {
  try {
    const on = sessionStorage.getItem(REPLAY) === "1";
    sessionStorage.removeItem(REPLAY);
    return on;
  } catch {
    return false;
  }
}
