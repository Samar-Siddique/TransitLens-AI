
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
  ["overview", "Overview", LayoutDashboard, "text-blue-500"],
  ["coverage", "Network coverage", Map, "text-emerald-500"],
  ["patterns", "Temporal patterns", Activity, "text-amber-500"],
  ["distribution", "Service distribution", Layers, "text-violet-500"],
  ["advanced", "Advanced analytics", ChartNoAxesCombined, "text-cyan-500"],
  ["passengers", "Passenger analytics", Users, "text-pink-500"],
  ["live", "Live tracking", RadioTower, "text-rose-500"],
  ["about", "Methodology", Info, "text-slate-500 dark:text-slate-400"],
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
        className="mobile iconbtn text-blue-500"
        aria-label={nav ? "Close menu" : "Open menu"}
        aria-expanded={nav}
        aria-controls="dashboard-sidebar"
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
    <aside
      id="dashboard-sidebar"
      aria-label="Main navigation"
      className={nav ? "sidebar open" : "sidebar"}
    >
      <div className="mb-2 flex justify-end lg:hidden">
        <button
          type="button"
          aria-label="Close menu"
          aria-expanded={nav}
          aria-controls="dashboard-sidebar"
          onClick={onClose}
          className="rounded-md p-2 text-blue-500 hover:bg-muted"
        >
          <X size={20} />
        </button>
      </div>

      <div className="brand">
        <div className="logo">
          <Route />
        </div>

        <div>
          TransitLens <b>AI</b>
          <small>TRANSPORT INTELLIGENCE</small>
        </div>
      </div>

      <div className="navlabel">WORKSPACE</div>

      {NAVIGATION_SECTIONS.map(([id, label, Icon, iconColor]) => (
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
          <Icon size={19} className={iconColor} />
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
