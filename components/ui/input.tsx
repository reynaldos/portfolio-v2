import * as React from "react";
import { cn } from "cn";

// shadcn Input on the site field style (square, 2px ink border, --field fill per view)
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn("field min-w-0 outline-none focus-visible:border-spot disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-bad", className)} {...props} />;
}

export { Input };
