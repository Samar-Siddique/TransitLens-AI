import { Button } from "../ui/button";
import { Tooltip } from "../ui/tooltip";
import { RotateCcw } from "lucide-react";
import { modes } from "../../lib/chart-data";
export default function DashboardFilters({
  draft,
  setDraft,
  setFilters,
  meta,
  metaError,
}) {
  return (
    <>
      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters({ ...draft });
        }}
      >
        <label>
          From
          <input
            type="date"
            value={draft.start_date}
            min={meta?.date_range?.start_date?.slice(0, 10)}
            max={draft.end_date || meta?.date_range?.end_date?.slice(0, 10)}
            onChange={(e) => setDraft({ ...draft, start_date: e.target.value })}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={draft.end_date}
            min={draft.start_date || meta?.date_range?.start_date?.slice(0, 10)}
            max={meta?.date_range?.end_date?.slice(0, 10)}
            onChange={(e) => setDraft({ ...draft, end_date: e.target.value })}
          />
        </label>
        <label>
          Transport mode
          <select
            value={draft.mode}
            onChange={(e) =>
              setDraft({ ...draft, mode: e.target.value, route_id: "" })
            }
          >
            <option value="">All modes</option>
            {(
              meta?.modes || modes.map((transport_mode) => ({ transport_mode }))
            ).map((r) => (
              <option key={r.transport_mode}>{r.transport_mode}</option>
            ))}
          </select>
        </label>
        <label>
          Route
          <select
            value={draft.route_id}
            onChange={(e) => setDraft({ ...draft, route_id: e.target.value })}
          >
            <option value="">All routes</option>
            {(meta?.routes || [])
              .filter((r) => !draft.mode || r.transport_mode === draft.mode)
              .map((r) => (
                <option key={r.route_id} value={r.route_id}>
                  {r.route_short_name} · {r.route_long_name}
                </option>
              ))}
          </select>
        </label>
        <Button
          className="primary"
          disabled={
            !!(
              draft.start_date &&
              draft.end_date &&
              draft.start_date > draft.end_date
            )
          }
        >
          Apply filters
        </Button>
        <Tooltip content="Reset">
          <Button
            variant="outline"
            type="button"
            aria-label="Reset filters"
            className="secondary group"
            onClick={() => {
              setDraft({
                start_date: "",
                end_date: "",
                mode: "",
                route_id: "",
              });
              setFilters({});
            }}
          >
            <RotateCcw
              size={18}
              className="transition-transform motion-safe:group-hover:animate-spin"
            />
          </Button>
        </Tooltip>
      </form>
      {metaError && (
        <div className="notice">Filter options unavailable: {metaError}</div>
      )}
    </>
  );
}
