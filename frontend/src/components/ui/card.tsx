import * as React from "react";
import { cn } from "../../lib/utils";
export const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "dashboard-card rounded-2xl border border-border text-foreground shadow-sm",
      className,
    )}
    {...props}
  />
));
Card.displayName = "Card";
