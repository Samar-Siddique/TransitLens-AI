import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "../../lib/utils";
export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    asChild?: boolean;
    variant?: "default" | "outline";
  }
>(({ className, asChild, variant = "default", ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50",
        variant === "default"
          ? "bg-blue-600 text-white hover:bg-blue-700"
          : "border border-border hover:bg-muted",
        className,
      )}
      {...props}
    />
  );
});
Button.displayName = "Button";
