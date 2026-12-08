import { ViewTransition } from "react";

// links and pushes that carry this type run the belt: the page goes out left, the next comes in from the right
export const BELT = ["belt"];

// Each page wraps its content in this. With no type (back, forward, map GO) the page swaps with no animation.
export function Belt({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={{ belt: "belt-in", default: "none" }} exit={{ belt: "belt-out", default: "none" }} default="none">
      {children}
    </ViewTransition>
  );
}
