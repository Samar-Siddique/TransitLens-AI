
import { RefreshCw, ServerOff } from "lucide-react";

import { Loader } from "./loader";
import { Button } from "./button";

interface BackendStartupProps {
  unavailable: boolean;
  onRetry: () => void;
}

export default function BackendStartup({
  unavailable,
  onRetry,
}: BackendStartupProps) {
  return (
    <main className="flex min-h-screen items-center
      justify-center bg-background px-4 text-foreground">

      <div className="dashboard-card w-full max-w-md
        rounded-2xl border border-border p-6 shadow-sm">

        {unavailable ? (
          <div role="alert" className="flex flex-col
            items-center gap-4 py-10 text-center">

            <ServerOff
              size={36}
              className="text-muted-foreground"
            />

            <h2 className="text-lg font-semibold">
              Unable to connect
            </h2>

            <p className="text-sm text-muted-foreground">
              The analytics server is taking longer
              than expected. Please try again.
            </p>

            <Button onClick={onRetry}>
              <RefreshCw size={16} className="mr-2" />
              Retry connection
            </Button>
          </div>
        ) : (
          <>
            <Loader
              title="Starting TransitLens AI"
              description="Connecting to the transport analytics server"
              className="w-full"
            />

            <p className="text-center text-xs
              leading-relaxed text-muted-foreground">
              The server may be waking up.
              Initial loading can take up to a minute
              or longer.
            </p>
          </>
        )}

      </div>
    </main>
  );
}
