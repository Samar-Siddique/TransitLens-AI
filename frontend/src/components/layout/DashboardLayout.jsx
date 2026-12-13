
import { useEffect, useState } from "react";
import {
  Route,
  LayoutDashboard,
  Map,
  Activity,
  Layers,
  ChartNoAxesCombined,
  Info,
  X,
  Menu,
  Sun,
  Moon,
  RefreshCw,
  LoaderCircle,
  Server,
  CircleAlert,
  RadioTower,
  Users,
} from "lucide-react";

import { Tooltip } from "../ui/tooltip";

// Navigation configuration
const NAVIGATION_SECTIONS = [
  ["overview", "Overview", LayoutDashboard],
  ["coverage", "Network coverage", Map],
  ["patterns", "Temporal patterns", Activity],
  ["distribution", "Service distribution", Layers],
  ["advanced", "Advanced analytics", ChartNoAxesCombined],
  ["passengers", "Passenger analytics", Users],
  ["live", "Live tracking", RadioTower],
  ["about", "Methodology", Info],
];

// API connection indicator
function ApiStatus({ loading, errors, metaError }) {
  const hasError =
    Object.keys(errors || {}).length > 0 ||
    Boolean(metaError);

  const status = loading
    ? {
        label: "Loading dashboard data...",
        Icon: LoaderCircle,
        className: "text-blue-500 motion-safe:animate-spin",
      }
    : hasError
      ? {
          label: "API request error — partial data",
          Icon: CircleAlert,
          className: "text-red-500",
        }
      : {
          label: "API connected",
          Icon: Server,
          className: "text-emerald-500",
        };

  const { Icon, label, className } = status;

  return (
    <Tooltip content={label}>
      <span
        className="iconbtn"
        role="status"
        aria-label={label}
        tabIndex={0}
      >
        <Icon size={21} className={className} />
      </span>
    </Tooltip>
  );
}

// Reusable header action
function HeaderAction({
  label,
  Icon,
  onClick,
  disabled = false,
  spinning = false,
}) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        className={`iconbtn ${
          disabled ? "cursor-not-allowed opacity-60" : ""
        }`}
        aria-label={label}
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) onClick();
        }}
      >
        <Icon
          size={21}
          className={
            spinning ? "motion-safe:animate-spin" : ""
          }
        />
      </button>
    </Tooltip>
  );
}

// Dashboard header
function DashboardHeader({
  nav,
  setNav,
  dark,
  setDark,
  loading,
  errors,
  metaError,
  refresh,
}) {
  return (
    <header>
      <button
        type="button"
        className="mobile iconbtn"
        aria-label={nav ? "Close menu" : "Open menu"}
        aria-expanded={nav}
        onClick={() => setNav((value) => !value)}
      >
        {nav ? <X /> : <Menu />}
      </button>

      <div className="crumb">
        Analytics <span>/</span> Helsinki region
      </div>

      <div className="headeractions">
        <ApiStatus
          loading={loading}
          errors={errors}
          metaError={metaError}
        />

        <HeaderAction
          label={
            dark
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          Icon={dark ? Sun : Moon}
          onClick={() => setDark(!dark)}
        />

        <HeaderAction
          label={
            loading
              ? "Refreshing dashboard..."
              : "Refresh dashboard"
          }
          Icon={RefreshCw}
          onClick={refresh}
          disabled={loading}
          spinning={loading}
        />
      </div>
    </header>
  );
}

// Dashboard sidebar
function DashboardSidebar({ nav, active, onNavigate, onClose }) {
  return (
    <aside className={nav ? "sidebar open" : "sidebar"}>
      <div className="brand">
        <div className="logo">
          <Route />
        </div>

        <div>
          TransitLens <b>AI</b>
          <small>TRANSPORT INTELLIGENCE</small>
        </div>
      </div>

      <button type="button" aria-label="Close menu" onClick={onClose} className="absolute right-2 top-2 rounded-md p-1 lg:hidden">
        <X size={18} />
      </button>
      <div className="navlabel">WORKSPACE</div>

      {NAVIGATION_SECTIONS.map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          className={`navitem ${
            active === id ? "selected" : ""
          }`}
          aria-current={
            active === id ? "location" : undefined
          }
          onClick={() => onNavigate(id)}
        >
          <Icon size={19} />
          {label}
        </button>
      ))}

      <div className="sidefoot">
        <span className="dot" /> HSL GTFS · Schedule data
        <br />
        <small>Arcada · Data visualization project</small>
      </div>
    </aside>
  );
}

// Main dashboard layout
export default function DashboardLayout({
  children,
  dark,
  setDark,
  loading,
  errors,
  metaError,
  refresh,
}) {
  const [nav, setNav] = useState(false);
  const [active, setActive] = useState("overview");

  useEffect(() => {
    if (!nav) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setNav(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [nav]);

  const handleNavigation = (id) => {
    setActive(id);
    setNav(false);

    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="app">
      {nav && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-[1000] bg-black/40 lg:hidden"
          onClick={() => setNav(false)}
        />
      )}
      <DashboardSidebar
        nav={nav}
        active={active}
        onNavigate={handleNavigation}
        onClose={() => setNav(false)}
      />

      <main>
        <DashboardHeader
          nav={nav}
          setNav={setNav}
          dark={dark}
          setDark={setDark}
          loading={loading}
          errors={errors}
          metaError={metaError}
          refresh={refresh}
        />

        <div className="content">{children}</div>
      </main>
    </div>
  );
}
