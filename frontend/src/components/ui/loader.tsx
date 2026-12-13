import { TrainFront } from "lucide-react";

interface LoaderProps {
  title?: string;
  description?: string;
  className?: string;
}

export function Loader({
  title = "Preparing your visualization",
  description = "Analyzing Helsinki's transport network",
  className = "",
}: LoaderProps) {
  return (
    <div
      role="status"
      className={`flex min-h-[350px] flex-col items-center
        justify-center gap-3 ${className}`}
    >
      {/* Animated transport icon */}
      <div className="relative flex h-16 w-16 items-center
        justify-center rounded-full bg-blue-500/5">

        <div className="absolute inset-0 rounded-full
          border-2 border-blue-500/10 border-t-blue-500
          border-r-blue-500 motion-safe:animate-spin" />

        <TrainFront className="h-7 w-7 text-blue-500" />
      </div>

      {/* Loading information */}
      <h3 className="mt-2 text-sm font-semibold">
        {title}
      </h3>

      <p className="text-center text-xs text-muted-foreground">
        {description}
      </p>

      {/* Animated analytics bars */}
      <div className="flex h-10 items-center gap-1">
        {Array.from({ length: 7 }, (_, index) => (
          <span
            key={index}
            className="loader-bar h-8 w-1.5 rounded-full
              bg-blue-500"
            style={{
              animationDelay: `${index * 0.12}s`,
            }}
          />
        ))}
      </div>

      {/* Indeterminate progress */}
      <div className="h-1 w-36 overflow-hidden
        rounded-full bg-blue-500/10">

        <div className="loader-progress h-full w-1/2
          rounded-full bg-blue-500" />
      </div>

      <span className="mt-2 text-[10px] font-medium
        tracking-[0.25em] text-muted-foreground">
        TRANSITLENS AI
      </span>
    </div>
  );
}