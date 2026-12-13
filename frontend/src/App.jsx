import PassengerSection from "./features/passengers/PassengerSection";
import LiveTrackingSection from "./features/live/LiveTrackingSection";
import { useTheme } from "./hooks/useTheme";
import { useFilters } from "./hooks/useFilters";
import { useDashboardData } from "./hooks/useDashboardData";
import DashboardLayout from "./components/layout/DashboardLayout";
import Hero from "./components/dashboard/Hero";
import DashboardFilters from "./components/dashboard/DashboardFilters";
import KPIGrid from "./components/dashboard/KPIGrid";
import { createChartPanel } from "./components/charts/createChartPanel";
import NetworkSection from "./features/NetworkSection";
import TemporalSection from "./features/TemporalSection";
import DistributionSection from "./features/DistributionSection";
import AdvancedSection from "./features/AdvancedSection";
import MethodologySection from "./features/MethodologySection";
import AssistantPanel from "./features/assistant/AssistantPanel";
import { useBackendReady } from "./hooks/useBackendReady";
import BackendStartup from "./components/ui/BackendStartup";


const EMPTY_ROWS = [];

export default function App() {
  const theme = useTheme();
  const { status, retry } = useBackendReady();

  if (status !== "ready") {
    return (
      <BackendStartup
        unavailable={status === "unavailable"}
        onRetry={retry}
      />
    );
  }

  return <DashboardApp theme={theme} />;
}

function DashboardApp({ theme }) {
  const filterState = useFilters();
  const dashboard = useDashboardData(filterState.filters);
  const rows = (endpoint) =>
    Array.isArray(dashboard.data[endpoint])
      ? dashboard.data[endpoint]
      : EMPTY_ROWS;
  const panel = createChartPanel({ ...dashboard, rows });
  const sectionProps = { rows, panel, dark: theme.dark };

  const handleAssistantAction = (action) => {
    if (action.filters) {
      filterState.setDraft(action.filters);
      filterState.setFilters(action.filters);
    }

    document.getElementById(action.section)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <DashboardLayout {...theme} {...dashboard}>
      <Hero meta={dashboard.meta} />
      <DashboardFilters
        {...filterState}
        meta={dashboard.meta}
        metaError={dashboard.metaError}
      />
      <KPIGrid {...dashboard} rows={rows} />
      <NetworkSection {...sectionProps} />
      <TemporalSection {...sectionProps} />
      <DistributionSection {...sectionProps} />
      <AdvancedSection {...sectionProps} />
      <PassengerSection dark={theme.dark} />
      <LiveTrackingSection dark={theme.dark} />
      <MethodologySection />
      <AssistantPanel
        dark={theme.dark}
        onAction={handleAssistantAction}
      />
    </DashboardLayout>
  );
}
