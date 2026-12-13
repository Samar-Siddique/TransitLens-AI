
import { useReducedMotion } from "framer-motion";
import {
  BusFront,
  TrainFront,
  TramFront,
  TrainFrontTunnel,
  Ship,
} from "lucide-react";

import { MODE_COLORS } from "../../features/live/vehicle";

const TRANSPORT_ROUTES = [
  {
    mode: "Bus",
    icon: BusFront,
    path: "M-40 200 H100 L170 130 V65 L220 15 H460",
    duration: 16,
    delay: 0,
    start: [100, 200],
  },
  {
    mode: "Metro",
    icon: TrainFrontTunnel,
    path: "M-40 75 H100 L170 145 H280 L460 -35",
    duration: 13,
    delay: -4,
    start: [170, 145],
  },
  {
    mode: "Tram",
    icon: TramFront,
    path: "M75 320 V205 L170 110 H290 V-40",
    duration: 18,
    delay: -8,
    start: [290, 110],
  },
  {
    mode: "Train",
    icon: TrainFront,
    path: "M-40 -40 L110 110 V170 L180 240 H460",
    duration: 20,
    delay: -5,
    start: [110, 170],
  },
  {
    mode: "Ferry",
    icon: Ship,
    path: "M155 320 L270 205 H340 L460 85",
    duration: 22,
    delay: -10,
    start: [340, 205],
  },
];

const STATIONS = [
  [100, 200],
  [170, 130],
  [170, 65],
  [220, 15],
  [100, 75],
  [170, 145],
  [280, 145],
  [75, 205],
  [170, 110],
  [290, 110],
  [110, 110],
  [110, 170],
  [180, 240],
  [270, 205],
  [340, 205],
];

export default function TransportNetworkAnimation() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="
        pointer-events-none absolute inset-y-0 right-0
        hidden w-[34%] overflow-hidden xl:block
      "
    >
      <svg
        viewBox="0 0 420 280"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid meet"
      >

        {/* Transport network routes */}
        {TRANSPORT_ROUTES.map(({ mode, path }) => (
          <path
            key={mode}
            d={path}
            fill="none"
            stroke={MODE_COLORS[mode]}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.4"
          />
        ))}

        {/* Network stations */}
        {STATIONS.map(([x, y]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="4.5"
            className="fill-card stroke-muted-foreground"
            strokeWidth="1.5"
            strokeOpacity="0.5"
          />
        ))}

        {/* Moving transport vehicles */}
        {TRANSPORT_ROUTES.map(
          ({ mode, icon: Icon, path, duration, delay, start }) => (
            <g
              key={mode}
              transform={
                reduceMotion
                  ? `translate(${start[0]} ${start[1]})`
                  : undefined
              }
            >
              <circle
                r="19"
                fill={MODE_COLORS[mode]}
                opacity="0.12"
              />

              <rect
                x="-13"
                y="-13"
                width="26"
                height="26"
                rx="7"
                fill={MODE_COLORS[mode]}
              />

              <Icon
                x={-9}
                y={-9}
                size={18}
                color="white"
                strokeWidth={2}
              />

              {!reduceMotion && (
                <animateMotion
                  path={path}
                  dur={`${duration}s`}
                  begin={`${delay}s`}
                  repeatCount="indefinite"
                  calcMode="paced"
                />
              )}
            </g>
          ),
        )}
      </svg>
    </div>
  );
}
