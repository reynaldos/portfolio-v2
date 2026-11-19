import * as React from "react";
import { cn } from "cn";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn("field min-h-20 leading-relaxed outline-none focus-visible:border-spot disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-bad", className)} {...props} />;
}

export { Textarea };
