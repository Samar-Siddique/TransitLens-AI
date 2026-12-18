import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";

import {
  Bus,
  ChevronDown,
  ChevronRight,
  MapPin,
  Ship,
  TramFront,
  TrainFrontTunnel,
  LoaderCircle,
  Route,
  Send,
  TrainFront,
  Trash2,
  X,
} from "lucide-react";
import ReactECharts from "echarts-for-react";
import axios from "axios";
import { MODE_COLORS } from "../live/vehicle";
import { Button } from "../../components/ui/button";
import { Tooltip } from "../../components/ui/tooltip";
import NavoraIcon from "./NavoraIcon";

// ======================================================
// Types
// ======================================================

interface Filters {
  start_date: string;
  end_date: string;
  mode: string;
  route_id: string;
}

interface Action {
  section: string;
  filters?: Filters;
}

interface Location {
  name: string;
}

interface JourneyLeg {
  mode: string;
  startTime: number;
  endTime: number;
  from: Location;
  to: Location;
  route?: {
    shortName: string;
  };
}

interface Journey {
  duration: number;
  walkDistance: number;
  legs: JourneyLeg[];
}

interface ChartData {
  title: string;
  labels: string[];
  values: number[];
}

interface AssistantReply {
  text: string;
  chart?: ChartData;
  action?: Action;
  sources?: string[];
  journeys?: Journey[];
}

interface Message {
  role: "user" | "assistant";
  content: string;
  reply?: AssistantReply;
}

interface LiveVehicle {
  mode: string;
  route: string;
  timestamp: number;
}

interface AssistantPanelProps {
  dark: boolean;
  onAction: (action: Action) => void;
  live?: LiveVehicle[];
}

interface ChatMessageProps {
  message: Message;
  dark: boolean;
}

interface ChatChartProps {
  chart: ChartData;
  dark: boolean;
}

interface JourneyCardProps {
  journey: Journey;
  fastest: boolean;
}

interface ChatInputProps {
  inputRef: RefObject<HTMLInputElement>;
  input: string;
  pending: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

interface DeleteConversationDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

// ======================================================
// Configuration
// ======================================================

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

const REQUEST_TIMEOUT = 90_000;
const LIVE_VEHICLE_MAX_AGE = 90_000;
const MAX_CONVERSATION_MESSAGES = 20;
const MAX_INPUT_LENGTH = 4000;

const DEFAULT_ERROR_MESSAGE =
  "Assistant unavailable. Check backend and API configuration.";

// ======================================================
// Utility functions
// ======================================================

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Helsinki",
  hour: "2-digit",
  minute: "2-digit",
});

const compactNumberFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  compactDisplay: "long",
  maximumFractionDigits: 1,
});

function formatTime(value: number): string {
  return timeFormatter.format(new Date(value));
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }
  }

  return DEFAULT_ERROR_MESSAGE;
}

function getLiveVehicleSnapshot(vehicles?: LiveVehicle[]) {
  if (!vehicles) {
    return undefined;
  }

  const now = Date.now();

  return vehicles
    .filter(
      (vehicle) =>
        now - vehicle.timestamp < LIVE_VEHICLE_MAX_AGE,
    )
    .map(({ mode, route }) => ({
      mode,
      route,
    }));
}

// ======================================================
// API service
// ======================================================

async function requestAssistant(
  messages: Message[],
  live?: LiveVehicle[],
  signal?: AbortSignal,
): Promise<AssistantReply> {
  const conversation = messages
    .slice(-MAX_CONVERSATION_MESSAGES)
    .map(({ role, content }) => ({
      role,
      content,
    }));

  const { data } = await axios.post<AssistantReply>(
    `${API_BASE_URL}/assistant/chat`,
    {
      messages: conversation,
      live: getLiveVehicleSnapshot(live),
    },
    {
      timeout: REQUEST_TIMEOUT,
      signal,
    },
  );

  return data;
}

// ======================================================
// Chat chart
// ======================================================

function ChatChart({ chart, dark }: ChatChartProps) {
  const options = useMemo(
    () => ({
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        valueFormatter: (value: string | number) =>
          compactNumberFormatter.format(Number(value)),
      },
      grid: {
        left: 12,
        right: 12,
        bottom: 15,
        top: 25,
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: chart.labels,
      },
      yAxis: {
        type: "value",
        axisLabel: {
          formatter: (value: number) => compactNumberFormatter.format(value),
        },
      },
      series: [
        {
          name: chart.title,
          type: "bar",
          data: chart.values,
          itemStyle: {
            color: "#3b82f6",
          },
        },
      ],
    }),
    [chart],
  );

  return (
    <ReactECharts
      style={{ height: 200 }}
      theme={dark ? "dark" : undefined}
      option={options}
    />
  );
}

// ======================================================
// Journey card
// ======================================================

const TRANSPORT_ICONS = {
  Bus, Metro: TrainFrontTunnel, Tram: TramFront, Train: TrainFront, Ferry: Ship,
};

function transportMode(mode: string) {
  const normalized = mode.toUpperCase();
  if (normalized === "RAIL") return "Train";
  if (normalized === "SUBWAY") return "Metro";
  return normalized.charAt(0) + normalized.slice(1).toLowerCase();
}

function TransportIcon({ mode, size = 18 }: { mode: string; size?: number }) {
  if (mode === "Walk") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
        <circle cx="13" cy="3.5" r="2" />
        <path d="M10 7a2 2 0 0 1 3.5-.5L16 10h4v2h-5l-2-2-1 5 4 3v5h-2v-4l-5-3-3 7H3l5-11-3 2-1-2 4-4z" />
      </svg>
    );
  }
  const Icon = TRANSPORT_ICONS[mode as keyof typeof TRANSPORT_ICONS] || Route;
  return <Icon size={size} className="shrink-0" aria-hidden="true" />;
}

function JourneyLegDetails({ leg }: { leg: JourneyLeg }) {
  const mode = transportMode(leg.mode);
  const color = MODE_COLORS[mode];
  const duration = Math.max(0, Math.round((leg.endTime - leg.startTime) / 60000));
  return (
    <div className="relative flex gap-2 pb-4">
      <span className="absolute bottom-0 left-[13px] top-7 border-l border-dashed border-border" aria-hidden="true" />
      <span className="z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" style={color ? { backgroundColor: color, color: "#fff" } : undefined}>
        <TransportIcon mode={mode} size={16} />
      </span>
      <div className="min-w-0 flex-1 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="font-semibold" style={{ color }}>{mode === "Walk" ? "Walk" : `${mode} ${leg.route?.shortName || ""}`}</span>
          <span className="text-muted-foreground">{duration} min</span>
        </div>
        <p className="mt-1 break-words"><span className="font-medium tabular-nums">{formatTime(leg.startTime)}</span> · {leg.from.name}</p>
        <p className="mt-1 break-words text-muted-foreground"><span className="tabular-nums">{formatTime(leg.endTime)}</span> · {leg.to.name}</p>
      </div>
    </div>
  );
}

function JourneyCard({ journey, fastest }: JourneyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const duration = Math.round(journey.duration / 60);
  const walkingDistance = Math.round(journey.walkDistance);
  const first = journey.legs[0];
  const last = journey.legs[journey.legs.length - 1];
  const transfers = Math.max(0, journey.legs.filter((leg) => transportMode(leg.mode) !== "Walk").length - 1);

  return (
    <div className="mt-2 min-w-0 rounded-xl border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={fastest ? "font-semibold text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
          {fastest ? "Fastest journey" : "Alternative journey"}
        </span>
        <span className="font-semibold tabular-nums">{duration} min</span>
      </div>
      {first && last && <p className="mt-1 text-lg font-semibold tabular-nums">{formatTime(first.startTime)} – {formatTime(last.endTime)}</p>}
      <div className="my-3 flex flex-wrap items-center gap-1">
        {journey.legs.map((leg, index) => {
          const mode = transportMode(leg.mode);
          const color = MODE_COLORS[mode];
          return (
            <span key={index} className="inline-flex items-center gap-1">
              {index > 0 && <ChevronRight size={12} className="shrink-0 text-muted-foreground" aria-hidden="true" />}
              <span title={`${mode} ${leg.route?.shortName || ""}`} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-muted-foreground" style={color ? { backgroundColor: color, color: "#fff" } : undefined}>
                <TransportIcon mode={mode} size={16} />
                {mode !== "Walk" && (leg.route?.shortName || mode)}
              </span>
            </span>
          );
        })}
        <ChevronRight size={12} className="text-muted-foreground" aria-hidden="true" />
        <MapPin size={16} className="text-emerald-600 dark:text-emerald-400" aria-label="Destination" />
      </div>
      <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <TransportIcon mode="Walk" size={14} /> {walkingDistance} m walking · {transfers} {transfers === 1 ? "transfer" : "transfers"}
      </p>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="mt-3 flex w-full items-center justify-between gap-2 border-t border-border pt-2 text-left text-xs font-medium text-blue-600 dark:text-blue-400">
        {expanded ? "Hide journey details" : "View journey details"}
        <ChevronDown size={16} className={expanded ? "rotate-180" : ""} />
      </button>
      {expanded && (
        <div className="mt-4">
          {journey.legs.map((leg, index) => <JourneyLegDetails key={index} leg={leg} />)}
          {last && <div className="flex items-center gap-2 text-xs font-medium"><MapPin size={18} className="mx-1 shrink-0 text-emerald-600 dark:text-emerald-400" /> Arrive at {last.to.name}</div>}
        </div>
      )}
    </div>
  );
}

function JourneyOptions({ journeys }: { journeys: Journey[] }) {
  const [showAlternatives, setShowAlternatives] = useState(false);
  const sorted = [...journeys].sort((a, b) => a.duration - b.duration);
  if (!sorted.length) return null;
  return (
    <div className="min-w-0">
      <JourneyCard journey={sorted[0]} fastest />
      {sorted.length > 1 && (
        <button type="button" aria-expanded={showAlternatives} onClick={() => setShowAlternatives(!showAlternatives)} className="mt-2 flex w-full items-center justify-between rounded-lg border border-border px-3 py-2 text-xs font-medium">
          {showAlternatives ? "Hide alternatives" : `Show ${sorted.length - 1} alternative ${sorted.length === 2 ? "journey" : "journeys"}`}
          <ChevronDown size={15} className={showAlternatives ? "rotate-180" : ""} />
        </button>
      )}
      {showAlternatives && sorted.slice(1).map((journey, index) => <JourneyCard key={index} journey={journey} fastest={false} />)}
    </div>
  );
}

// ======================================================
// Chat message
// ======================================================

function ChatMessage({ message, dark }: ChatMessageProps) {
  const isUser = message.role === "user";

  const messageClassName = isUser
    ? "ml-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
    : "min-w-0 border border-border bg-background";

  const { chart, sources, journeys } = message.reply ?? {};

  return (
    <article
      className={`rounded-lg p-3 text-sm ${messageClassName}`}
    >
      {!isUser && (
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <NavoraIcon size={14} />
          <span>Navora</span>
        </div>
      )}
      <p className="whitespace-pre-wrap break-words">
        {message.content}
      </p>

      {chart && chart.values.length > 0 && (
        <ChatChart chart={chart} dark={dark} />
      )}

      {sources?.map((source) => (
        <p
          key={source}
          className="mt-1 break-all text-xs opacity-70"
        >
          Source: {source}
        </p>
      ))}

      {journeys && <JourneyOptions journeys={journeys} />}
    </article>
  );
}

// ======================================================
// Empty chat state
// ======================================================

function ChatWelcome() {
  return (
    <div className="px-2 py-5 text-center">
      <NavoraIcon size={64} className="mx-auto mb-3" />
      <h3 className="text-lg font-semibold">Hi, I’m Navora</h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Ask me about Helsinki public transport.
      </p>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div role="status" className="flex items-center gap-3 text-xs text-muted-foreground">
      <NavoraIcon size={36} />
      <span>Analyzing transport data</span>
      <span aria-hidden="true" className="flex gap-1">
        {[0, 1, 2].map((index) => (
          <span key={index} className="tl-ai-dot h-1.5 w-1.5 rounded-full bg-blue-500" style={{ animationDelay: `${index * 150}ms` }} />
        ))}
      </span>
    </div>
  );
}

// ======================================================
// Chat input
// ======================================================

function ChatInput({
  inputRef,
  input,
  pending,
  disabled,
  onChange,
  onSubmit,
}: ChatInputProps) {
  const isDisabled = disabled || pending || !input.trim();

  return (
    <form
      className="flex gap-2 border-t border-border p-3"
      onSubmit={onSubmit}
    >
      <input
        ref={inputRef}
        type="text"
        disabled={disabled}
        value={input}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Message Navora about Helsinki transport..."
        aria-label="Your question"
        maxLength={MAX_INPUT_LENGTH}
        className="
          min-w-0 flex-1 rounded-md border border-border
          bg-background p-2 text-sm max-sm:text-base
        "
      />

      <button
        type="submit"
        disabled={isDisabled}
        aria-label="Send question"
        className="
          rounded-md bg-blue-600 p-2 text-white
          transition-colors hover:bg-blue-700
          disabled:cursor-not-allowed disabled:opacity-50
        "
      >
        {pending ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : (
          <Send size={18} />
        )}
      </button>
    </form>
  );
}

// ======================================================
// Assistant header
// ======================================================

function DeleteConversationDialog({
  onCancel,
  onConfirm,
}: DeleteConversationDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButtonRef.current?.focus();
  }, []);

  return (
    <div
      role="alertdialog"
      aria-labelledby="delete-conversation-title"
      aria-describedby="delete-conversation-description"
      className="
        mx-auto mt-8 w-full max-w-sm rounded-2xl border
        border-border bg-background p-5 text-foreground shadow-lg
      "
    >
      <h2
        id="delete-conversation-title"
        className="text-lg font-semibold"
      >
        Delete conversation?
      </h2>
      <p
        id="delete-conversation-description"
        className="mt-2 text-sm text-muted-foreground"
      >
        This will permanently clear the current chat history.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button
          ref={cancelButtonRef}
          type="button"
          variant="outline"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="button"
          className="bg-red-600 hover:bg-red-700 focus-visible:ring-red-500"
          onClick={onConfirm}
        >
          Delete Conversation
        </Button>
      </div>
    </div>
  );
}

function AssistantHeader({
  onClose,
  onDelete,
  canDelete,
  deleteButtonRef,
}: {
  onClose: () => void;
  onDelete: () => void;
  canDelete: boolean;
  deleteButtonRef: RefObject<HTMLButtonElement>;
}) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-blue-700 to-indigo-700 p-4 text-white">
      <div className="flex min-w-0 items-center gap-3">
        <NavoraIcon size={48} />
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Navora</h2>
          <p className="mt-1 text-xs text-blue-100">TransitLens AI assistant</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Tooltip content="Delete conversation">
          <button
            ref={deleteButtonRef}
            type="button"
            aria-label="Delete conversation"
            disabled={!canDelete}
            onClick={onDelete}
            className="
              rounded-lg p-2 text-white transition-colors
              hover:bg-red-500/15 hover:text-red-200
              disabled:cursor-not-allowed disabled:opacity-40
              disabled:hover:bg-transparent disabled:hover:text-white
            "
          >
            <Trash2 size={20} />
          </button>
        </Tooltip>
        <button
          type="button"
          aria-label="Close assistant"
          onClick={onClose}
          className="rounded-lg p-2 transition-colors hover:bg-white/15"
        >
          <X size={20} />
        </button>
      </div>
    </header>
  );
}

const ASSISTANT_STYLES = `
  @keyframes tl-ai-glow {
    0%, 100% { box-shadow: 0 5px 20px rgb(37 99 235 / 30%); }
    50% { box-shadow: 0 5px 28px rgb(99 102 241 / 55%); }
  }
  @keyframes tl-ai-enter {
    from { opacity: 0; transform: translateY(10px) scale(.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes tl-ai-typing {
    0%, 60%, 100% { transform: translateY(0); opacity: .5; }
    30% { transform: translateY(-4px); opacity: 1; }
  }
  .tl-ai-launcher { animation: tl-ai-glow 3s ease-in-out infinite; }
  .tl-ai-panel { animation: tl-ai-enter .22s ease-out both; transform-origin: bottom right; }
  .tl-ai-dot { animation: tl-ai-typing 1.2s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .tl-ai-launcher, .tl-ai-panel, .tl-ai-dot { animation: none; }
  }
`;

// ======================================================
// Main assistant panel
// ======================================================

export default function AssistantPanel({
  dark,
  onAction,
  live,
}: AssistantPanelProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const assistantRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const requestInFlight = useRef(false);
  const requestControllerRef = useRef<AbortController | null>(null);
  const requestVersionRef = useRef(0);
  const focusInputAfterDeleteRef = useRef(false);
  const focusDeleteButtonAfterCancelRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        assistantRef.current &&
        !assistantRef.current.contains(event.target)
      ) {
        setOpen(false);
        setDeleteDialogOpen(false);
      }
    }

    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (deleteDialogOpen) {
          cancelDeleteConversation();
          return;
        }
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick, true);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick, true);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [open, deleteDialogOpen]);

  useEffect(
    () => () => {
      requestVersionRef.current += 1;
      requestControllerRef.current?.abort();
    },
    [],
  );

  useEffect(() => {
    if (deleteDialogOpen || !open) return;

    if (focusInputAfterDeleteRef.current) {
      focusInputAfterDeleteRef.current = false;
      inputRef.current?.focus();
    } else if (focusDeleteButtonAfterCancelRef.current) {
      focusDeleteButtonAfterCancelRef.current = false;
      deleteButtonRef.current?.focus();
    }
  }, [deleteDialogOpen, open]);

  useEffect(() => {
    if (open && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [open, messages, pending]);

  function closeAssistant() {
    setOpen(false);
    setDeleteDialogOpen(false);
    triggerRef.current?.focus();
  }

  function cancelDeleteConversation() {
    focusDeleteButtonAfterCancelRef.current = true;
    setDeleteDialogOpen(false);
  }

  function deleteConversation() {
    requestVersionRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    requestInFlight.current = false;
    setMessages([]);
    setInput("");
    setPending(false);
    setDeleteDialogOpen(false);
    focusInputAfterDeleteRef.current = true;
  }

  async function sendMessage(question: string) {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || requestInFlight.current) {
      return;
    }

    const userMessage: Message = {
      role: "user",
      content: trimmedQuestion,
    };

    const nextMessages = [...messages, userMessage];
    const requestId = ++requestVersionRef.current;
    const controller = new AbortController();

    requestInFlight.current = true;
    requestControllerRef.current = controller;
    setMessages(nextMessages);
    setInput("");
    setPending(true);

    try {
      const reply = await requestAssistant(
        nextMessages,
        live,
        controller.signal,
      );

      if (
        controller.signal.aborted ||
        requestId !== requestVersionRef.current
      ) {
        return;
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: reply.text,
        reply,
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);

      if (reply.action) {
        onAction(reply.action);
      }
    } catch (error) {
      if (
        controller.signal.aborted ||
        requestId !== requestVersionRef.current
      ) {
        return;
      }

      const errorMessage: Message = {
        role: "assistant",
        content: getErrorMessage(error),
      };

      setMessages((previous) => [
        ...previous,
        errorMessage,
      ]);
    } finally {
      if (requestId === requestVersionRef.current) {
        requestControllerRef.current = null;
        requestInFlight.current = false;
        setPending(false);
      }
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    void sendMessage(input);
  }

  function handleToggle() {
    setOpen((previous) => !previous);
  }

  return (
    <div ref={assistantRef} className="fixed bottom-5 right-5 z-[2000] max-sm:bottom-[max(12px,env(safe-area-inset-bottom))] max-sm:right-3">
      <style>{ASSISTANT_STYLES}</style>
      {open && (
        <section
          aria-label="Navora assistant"
          className="
            tl-ai-panel mb-3 flex h-[min(650px,75dvh)]
            w-[min(380px,calc(100vw-40px))] max-sm:w-[min(380px,calc(100vw-24px))] max-sm:max-h-[calc(100dvh-100px)]
            flex-col overflow-hidden rounded-2xl
            border border-border bg-card
            text-foreground shadow-xl
          "
        >
          <AssistantHeader
            onClose={closeAssistant}
            onDelete={() => setDeleteDialogOpen(true)}
            canDelete={messages.length > 0}
            deleteButtonRef={deleteButtonRef}
          />

          <div
            ref={messagesRef}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3"
            role="log"
            aria-live="polite"
          >
            {deleteDialogOpen ? (
              <DeleteConversationDialog
                onCancel={cancelDeleteConversation}
                onConfirm={deleteConversation}
              />
            ) : (
              <>
                {messages.length === 0 && <ChatWelcome />}

                {messages.map((message, index) => (
                  <ChatMessage
                    key={index}
                    message={message}
                    dark={dark}
                  />
                ))}

                {pending && <TypingIndicator />}
              </>
            )}
          </div>

          <ChatInput
            inputRef={inputRef}
            input={input}
            pending={pending}
            disabled={deleteDialogOpen}
            onChange={setInput}
            onSubmit={handleSubmit}
          />
        </section>
      )}

      <button
        type="button"
        ref={triggerRef}
        aria-expanded={open}
        aria-label={open ? "Close Navora assistant" : "Open Navora assistant"}
        onClick={handleToggle}
        className="
          tl-ai-launcher ml-auto flex items-center gap-3
          rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5
          text-white shadow-lg transition-transform hover:scale-105
        "
      >
        {open ? (
          <X size={22} />
        ) : (
          <NavoraIcon size={36} />
        )}
        <span className="text-sm font-semibold">{open ? "Close" : "Navora"}</span>
      </button>
    </div>
  );
}
