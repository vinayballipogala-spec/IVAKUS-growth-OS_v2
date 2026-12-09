import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Camera,
  ClipboardCheck,
  PhoneCall,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { OperationalRole } from '../../types/crm';
import { getMemberOperationalRoles, memberHasOperationalRole } from '../../services/crmUtils';
import { ScoutCaptureTab } from './fielddemo/ScoutCaptureTab';
import { CoordinatorWorkspaceTab } from './fielddemo/CoordinatorWorkspaceTab';
import { DemoCalendarTab } from './fielddemo/DemoCalendarTab';
import { SalesExecWorkspaceTab } from './fielddemo/SalesExecWorkspaceTab';
import { SelfServiceDemoTab } from './fielddemo/SelfServiceDemoTab';
import { FieldDemoDashboardTab } from './fielddemo/FieldDemoDashboardTab';

export type FieldDemoSubTab =
  | 'scout'
  | 'coordinator'
  | 'calendar'
  | 'sales_exec'
  | 'self_service_demo'
  | 'dashboard';

const ALL_TABS: Array<{
  id: FieldDemoSubTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  requiredRoles: OperationalRole[];
  alwaysAccessible?: boolean;
}> = [
  {
    id: 'scout',
    label: 'Scout Capture',
    icon: Camera,
    requiredRoles: ['Scout', 'Management / Admin'],
  },
  {
    id: 'coordinator',
    label: 'Appointment Coordination',
    icon: PhoneCall,
    requiredRoles: ['Appointment Coordinator', 'Management / Admin'],
  },
  {
    id: 'calendar',
    label: 'Demo Calendar',
    icon: Calendar,
    requiredRoles: ['Appointment Coordinator', 'Sales Executive', 'Management / Admin'],
  },
  {
    id: 'sales_exec',
    label: 'Sales Exec Workspace',
    icon: ClipboardCheck,
    requiredRoles: ['Sales Executive', 'Management / Admin'],
  },
  {
    id: 'self_service_demo',
    label: 'Self-Service AI Demo',
    icon: Sparkles,
    requiredRoles: [],
    alwaysAccessible: true,
  },
  {
    id: 'dashboard',
    label: 'Ops Analytics',
    icon: BarChart3,
    requiredRoles: ['Appointment Coordinator', 'Management / Admin'],
  },
];

export const FieldDemoOperationsView: React.FC = () => {
  const { state, currentUser, setActiveSection } = useCrm();

  const currentRoles = useMemo(
    () => getMemberOperationalRoles(currentUser),
    [currentUser]
  );

  const allowedTabs = useMemo(
    () =>
      ALL_TABS.filter(
        (t) =>
          t.alwaysAccessible ||
          t.requiredRoles.some((r) => memberHasOperationalRole(currentUser, r))
      ),
    [currentUser]
  );

  const [activeTab, setActiveTab] = useState<FieldDemoSubTab>(() => {
    if (memberHasOperationalRole(currentUser, 'Appointment Coordinator')) return 'coordinator';
    if (memberHasOperationalRole(currentUser, 'Scout')) return 'scout';
    if (memberHasOperationalRole(currentUser, 'Sales Executive')) return 'sales_exec';
    return 'dashboard';
  });

  // Ensure active tab always respects switched operator's operational roles
  useEffect(() => {
    if (!allowedTabs.some((t) => t.id === activeTab) && allowedTabs.length > 0) {
      setActiveTab(allowedTabs[0].id);
    }
  }, [allowedTabs, activeTab]);

  const scoutCount = (state.scoutSubmissions || []).length;
  const dupCount = (state.scoutSubmissions || []).filter(
    (s) => s.verificationStatus === 'Duplicate Flagged'
  ).length;
  const scheduledDemosCount = state.demos.filter(
    (d) => d.status === 'Scheduled' || d.status === 'Rescheduled'
  ).length;

  return (
    <div className="space-y-4">
      {/* Module Header + Role Indicator */}
      <div className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-zinc-900">
            Field &amp; Demo Operations
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            3-Role Acquisition Engine: Field Scout Capture · Appointment Coordination · Sales Executive Demo Execution · Public AI Sandbox
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-medium text-zinc-900">{currentUser.name}</div>
            <div className="text-[11px] text-zinc-500">
              Active Roles: <span className="font-medium text-burgundy-700">{currentRoles.join(', ')}</span>
            </div>
          </div>

          {memberHasOperationalRole(currentUser, 'Management / Admin') && (
            <button
              type="button"
              onClick={() => setActiveSection('team')}
              className="h-8 px-2.5 rounded border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5"
              title="Assign Scout, Appointment Coordinator & Sales Executive roles in Team Management"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Assign Roles</span>
            </button>
          )}
        </div>
      </div>

      {/* Role-Scoped Sub-Navigation Tabs */}
      <div className="bg-white border border-zinc-200 rounded-lg p-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {allowedTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-8 px-3 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-burgundy-700 text-white'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'coordinator' && dupCount > 0 && (
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'text-amber-200' : 'text-amber-700 font-semibold'
                    }`}
                  >
                    ({dupCount} dup)
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden xl:flex items-center gap-3 px-2 text-[11px] font-mono tabular-nums text-zinc-500">
          <span>
            <Users className="w-3 h-3 inline mr-1" />
            Scouts: {scoutCount} captures
          </span>
          <span>·</span>
          <span>Scheduled Demos: {scheduledDemosCount}</span>
        </div>
      </div>

      {/* Active Workspace View */}
      {activeTab === 'scout' && <ScoutCaptureTab />}
      {activeTab === 'coordinator' && <CoordinatorWorkspaceTab />}
      {activeTab === 'calendar' && <DemoCalendarTab />}
      {activeTab === 'sales_exec' && <SalesExecWorkspaceTab />}
      {activeTab === 'self_service_demo' && <SelfServiceDemoTab />}
      {activeTab === 'dashboard' && <FieldDemoDashboardTab />}
    </div>
  );
};
