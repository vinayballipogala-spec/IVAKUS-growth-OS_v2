import React, { useState } from 'react';
import { CrmProvider, useCrm } from './context/CrmContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/Badges';
import { AddBuildingModal } from './components/modals/AddBuildingModal';
import { CsvImportModal } from './components/modals/CsvImportModal';
import { GateScannerModal } from './components/modals/GateScannerModal';
import { AiGrowthManagerDrawer } from './components/modals/AiGrowthManagerDrawer';
import { ApprovalCentreModal } from './components/modals/ApprovalCentreModal';
import { OverviewView } from './components/views/OverviewView';
import { MyWorkView } from './components/views/MyWorkView';
import { BuildingsListView } from './components/views/BuildingsListView';
import { BuildingDetailView } from './components/views/BuildingDetailView';
import { OpportunitiesView } from './components/views/OpportunitiesView';
import { ActivitiesView } from './components/views/ActivitiesView';
import { TeamView } from './components/views/TeamView';
import { ReportsView } from './components/views/ReportsView';
import { AdoptionView } from './components/views/AdoptionView';
import { MarketingStudioView } from './components/views/MarketingStudioView';
import { RepContentKitView } from './components/views/RepContentKitView';
import { FieldDemoOperationsView } from './components/views/FieldDemoOperationsView';

const WorkspaceRouter: React.FC = () => {
  const {
    currentUser,
    activeSection,
    selectedBuildingId,
    isAddBuildingOpen,
    setIsAddBuildingOpen,
    isGateScannerOpen,
    setIsGateScannerOpen,
  } = useCrm();
  const [csvOpen, setCsvOpen] = useState(false);
  const isAdmin = currentUser.role === 'Founder' || currentUser.role === 'Technical Lead';

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewView />;
      case 'my_work':
        return <MyWorkView />;
      case 'field_demo':
        return <FieldDemoOperationsView />;
      case 'buildings':
        return selectedBuildingId ? (
          <BuildingDetailView />
        ) : (
          <BuildingsListView onOpenCsvImport={() => setCsvOpen(true)} />
        );
      case 'opportunities':
        return <OpportunitiesView />;
      case 'sales_kit':
        return <RepContentKitView mode="acquisition" />;
      case 'activities':
        return <ActivitiesView />;
      case 'team':
        return <TeamView />;
      case 'reports':
        return <ReportsView />;
      case 'adoption':
        return <AdoptionView />;
      case 'adoption_kit':
        return <RepContentKitView mode="adoption" />;
      case 'marketing':
        return isAdmin ? <MarketingStudioView /> : <RepContentKitView mode="acquisition" />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <AppShell onOpenCsvImport={() => setCsvOpen(true)}>
      {renderSection()}
      <AddBuildingModal
        open={isAddBuildingOpen}
        onClose={() => setIsAddBuildingOpen(false)}
      />
      <GateScannerModal
        open={isGateScannerOpen}
        onClose={() => setIsGateScannerOpen(false)}
      />
      <CsvImportModal open={csvOpen} onClose={() => setCsvOpen(false)} />
      <AiGrowthManagerDrawer />
      <ApprovalCentreModal />
      <ToastContainer />
    </AppShell>
  );
};

export default function App() {
  return (
    <CrmProvider>
      <WorkspaceRouter />
    </CrmProvider>
  );
}
