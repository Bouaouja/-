'use client';

import { useEffect } from 'react';
import { SidebarProvider, SidebarInset, Sidebar, SidebarTrigger } from '@/components/ui/sidebar';
import AppSidebar from '@/components/dashboard/app-sidebar';
import type { SectionId } from '@/lib/types';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { ALL_SECTIONS } from '@/lib/permissions';
import { Button } from '@/components/ui/button';
import { Sun, Moon, ShieldAlert } from 'lucide-react';
import { useTheme } from 'next-themes';
import NotificationBell from '@/components/dashboard/notification-bell';

// Existing & Enhanced Sections
import SearchSection from '@/components/dashboard/sections/search-section';
import MessagesSection from '@/components/dashboard/sections/messages-section';
import AddMemberSection from '@/components/dashboard/sections/add-member-section';
import PaymentSection from '@/components/dashboard/sections/payment-section';
import EditDataSection from '@/components/dashboard/sections/edit-data-section';
import StaffSection from '@/components/dashboard/sections/staff-section';
import ReportsSection from '@/components/dashboard/sections/reports-section';
import PaidMembersReportSection from '@/components/dashboard/sections/paid-members-report-section';
import ExpensesSection from '@/components/dashboard/sections/expenses-section';

// New Smart, Administrative & Financial Sections
import LiveDashboardSection from '@/components/dashboard/sections/live-dashboard-section';
import AiAssistantSection from '@/components/dashboard/sections/ai-assistant-section';
import SubscriptionAlertsSection from '@/components/dashboard/sections/subscription-alerts-section';
import MembershipRequestsSection from '@/components/dashboard/sections/membership-requests-section';
import MemberProfileSection from '@/components/dashboard/sections/member-profile-section';
import MembershipCardsSection from '@/components/dashboard/sections/membership-cards-section';
import FamiliesBranchesSection from '@/components/dashboard/sections/families-branches-section';
import AttendanceSection from '@/components/dashboard/sections/attendance-section';
import ComplaintsSection from '@/components/dashboard/sections/complaints-section';
import MeetingsSection from '@/components/dashboard/sections/meetings-section';
import ArchiveSection from '@/components/dashboard/sections/archive-section';
import DecisionsSection from '@/components/dashboard/sections/decisions-section';
import TreasurySection from '@/components/dashboard/sections/treasury-section';
import RevenuesSection from '@/components/dashboard/sections/revenues-section';
import DebtsSection from '@/components/dashboard/sections/debts-section';
import VouchersSection from '@/components/dashboard/sections/vouchers-section';
import SubscriptionsPlansSection from '@/components/dashboard/sections/subscriptions-plans-section';
import MemberStatementSection from '@/components/dashboard/sections/member-statement-section';
import BudgetSection from '@/components/dashboard/sections/budget-section';
import ProfitReportSection from '@/components/dashboard/sections/profit-report-section';
import FinancialLedgerSection from '@/components/dashboard/sections/financial-ledger-section';
import AuditLogSection from '@/components/dashboard/sections/audit-log-section';
import BackupSection from '@/components/dashboard/sections/backup-section';

export type Section = SectionId;

const sectionComponents: Record<SectionId, React.ComponentType> = {
  'live-dashboard': LiveDashboardSection,
  'ai-assistant': AiAssistantSection,
  messages: MessagesSection,
  'subscription-alerts': SubscriptionAlertsSection,
  search: SearchSection,
  'add-member': AddMemberSection,
  edit: EditDataSection,
  'membership-requests': MembershipRequestsSection,
  'member-profile': MemberProfileSection,
  'membership-cards': MembershipCardsSection,
  'families-branches': FamiliesBranchesSection,
  attendance: AttendanceSection,
  complaints: ComplaintsSection,
  meetings: MeetingsSection,
  archive: ArchiveSection,
  decisions: DecisionsSection,
  treasury: TreasurySection,
  payment: PaymentSection,
  subscriptions: SubscriptionsPlansSection,
  revenues: RevenuesSection,
  expenses: ExpensesSection,
  debts: DebtsSection,
  vouchers: VouchersSection,
  'member-statement': MemberStatementSection,
  budget: BudgetSection,
  'profit-report': ProfitReportSection,
  'financial-ledger': FinancialLedgerSection,
  reports: ReportsSection,
  'paid-report': PaidMembersReportSection,
  staff: StaffSection,
  'audit-log': AuditLogSection,
  backup: BackupSection,
};

export default function DashboardLayout() {
  const { hasPermission } = useFirebase();
  const { activeSection, setActiveSection } = useAssociation();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!hasPermission(activeSection)) {
      const firstAllowed = ALL_SECTIONS.find((s) => hasPermission(s.id));
      if (firstAllowed && firstAllowed.id !== activeSection) {
        setActiveSection(firstAllowed.id);
      }
    }
  }, [activeSection, hasPermission, setActiveSection]);

  const ActiveComponent = sectionComponents[activeSection] || LiveDashboardSection;
  const allowed = hasPermission(activeSection);

  return (
    <SidebarProvider>
      <div className="flex w-full relative min-h-screen">
        {/* شريط الأدوات العلوي العائم */}
        <div className="fixed top-4 left-4 z-[60] print:hidden flex items-center gap-3">
          <NotificationBell />
          <Button
            variant="outline"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="rounded-full h-10 w-10 shadow-md bg-background border-primary/20"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 text-yellow-500" />
            ) : (
              <Moon className="h-5 w-5 text-slate-700" />
            )}
          </Button>
        </div>

        <div className="fixed top-4 right-4 z-[60] print:hidden md:hidden">
          <SidebarTrigger className="h-10 w-10 rounded-full shadow-md bg-background border border-primary/20" />
        </div>

        <div className="print:hidden">
          <Sidebar side="right">
            <AppSidebar activeSection={activeSection} setActiveSection={setActiveSection} />
          </Sidebar>
        </div>

        <SidebarInset className="w-full">
          <div className="p-4 md:p-8 pt-16 md:pt-16 print:p-0">
            {allowed ? (
              <ActiveComponent />
            ) : (
              <div className="flex flex-col items-center justify-center h-96 text-center">
                <ShieldAlert className="h-14 w-14 text-destructive mb-3" />
                <h2 className="text-xl font-bold">غير مصرح لك بالوصول لهذا القسم</h2>
                <p className="text-sm text-muted-foreground mt-1">تواصل مع مدير المنظومة لتعديل صلاحياتك.</p>
              </div>
            )}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
