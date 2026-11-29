'use client';

import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
} from '@/components/ui/sidebar';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import type { SectionId } from '@/lib/types';
import { SECTION_GROUPS, ALL_SECTIONS } from '@/lib/permissions';
import {
  Activity,
  Bot,
  MessageSquare,
  BellRing,
  Search,
  UserPlus,
  Settings,
  FilePlus2,
  UserSquare2,
  IdCard,
  GitBranch,
  ClipboardCheck,
  MessageSquareWarning,
  CalendarDays,
  FolderArchive,
  Gavel,
  Vault,
  CircleDollarSign,
  CalendarClock,
  TrendingUp,
  Receipt,
  AlertTriangle,
  FileCheck2,
  ReceiptText,
  Scale,
  PieChart,
  BookOpenCheck,
  BarChart3,
  UserCheck,
  Users,
  History,
  DatabaseBackup,
  LogOut,
  Power,
  PowerOff,
  Sun,
  Moon,
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from 'next-themes';

interface AppSidebarProps {
  activeSection: SectionId;
  setActiveSection: (section: SectionId) => void;
}

const SECTION_ICONS: Record<SectionId, React.ComponentType<{ className?: string }>> = {
  'live-dashboard': Activity,
  'ai-assistant': Bot,
  messages: MessageSquare,
  'subscription-alerts': BellRing,
  search: Search,
  'add-member': UserPlus,
  edit: Settings,
  'membership-requests': FilePlus2,
  'member-profile': UserSquare2,
  'membership-cards': IdCard,
  'families-branches': GitBranch,
  attendance: ClipboardCheck,
  complaints: MessageSquareWarning,
  meetings: CalendarDays,
  archive: FolderArchive,
  decisions: Gavel,
  treasury: Vault,
  payment: CircleDollarSign,
  subscriptions: CalendarClock,
  revenues: TrendingUp,
  expenses: Receipt,
  debts: AlertTriangle,
  vouchers: FileCheck2,
  'member-statement': ReceiptText,
  budget: Scale,
  'profit-report': PieChart,
  'financial-ledger': BookOpenCheck,
  reports: BarChart3,
  'paid-report': UserCheck,
  staff: Users,
  'audit-log': History,
  backup: DatabaseBackup,
};

export default function AppSidebar({ activeSection, setActiveSection }: AppSidebarProps) {
  const { logout, activeUser, maintenanceMode, toggleMaintenance, hasPermission } = useFirebase();
  const { membershipRequests, complaints } = useAssociation();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const pendingReqCount = membershipRequests.filter((r) => r.status === 'pending').length;
  const openCmpCount = complaints.filter((c) => c.status !== 'resolved').length;

  const handleToggleMaintenance = () => {
    const newStatus = !maintenanceMode;
    toggleMaintenance(newStatus);
    toast({
      title: newStatus ? 'تم إيقاف النظام' : 'تم تشغيل النظام',
      description: newStatus
        ? 'النظام الآن تحت الصيانة للجميع عدا المديرين.'
        : 'النظام متاح الآن للجميع بشكل طبيعي.',
      variant: newStatus ? 'destructive' : 'default',
    });
  };

  return (
    <div className="flex h-screen flex-col border-l bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="border-b border-sidebar-border text-right p-4 pr-5">
        <div className="flex items-center justify-end gap-3">
          <div className="text-right">
            <h2 className="text-xl font-bold text-primary leading-tight">جمعية آل بوعوجة</h2>
            <p className="text-xs text-muted-foreground">{activeUser?.name || 'لوحة التحكم'}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-sm ring-1 ring-primary/20 overflow-hidden shrink-0">
            <img
              src="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg"
              alt="شعار قبيلة بوعوجه"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex-1 overflow-y-auto px-2 py-2">
        {SECTION_GROUPS.map((group) => {
          const visibleItems = ALL_SECTIONS.filter(
            (s) => s.group === group.id && hasPermission(s.id)
          );
          if (visibleItems.length === 0) return null;
          return (
            <SidebarGroup key={group.id} className="py-1.5">
              <SidebarGroupLabel className="justify-end text-xs font-extrabold text-primary/80 px-2">
                {group.title}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const Icon = SECTION_ICONS[item.id];
                    const badgeCount =
                      item.id === 'membership-requests'
                        ? pendingReqCount
                        : item.id === 'complaints'
                        ? openCmpCount
                        : 0;
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          onClick={() => setActiveSection(item.id)}
                          isActive={activeSection === item.id}
                          className="justify-end text-sm py-2"
                        >
                          {badgeCount > 0 && (
                            <span className="ml-auto rounded-full bg-destructive text-white text-[10px] font-bold px-1.5 py-0.5">
                              {badgeCount}
                            </span>
                          )}
                          <span>{item.label}</span>
                          <Icon className="h-4 w-4 shrink-0" />
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}

        <SidebarSeparator className="my-2" />

        <SidebarMenu className="px-2 pb-6">
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="justify-end text-sm"
            >
              <span>{theme === 'dark' ? 'المظهر الفاتح' : 'المظهر الداكن'}</span>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </SidebarMenuButton>
          </SidebarMenuItem>

          {activeUser?.role === 'admin' && (
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={handleToggleMaintenance}
                className={`justify-end text-sm mt-1 ${
                  maintenanceMode
                    ? 'bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20'
                    : 'text-emerald-600 hover:bg-emerald-50'
                }`}
              >
                <span>{maintenanceMode ? 'تشغيل النظام' : 'إيقاف النظام (صيانة)'}</span>
                {maintenanceMode ? <Power className="h-4 w-4" /> : <PowerOff className="h-4 w-4" />}
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}

          <SidebarMenuItem>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <SidebarMenuButton
                  variant="default"
                  className="justify-end text-destructive bg-transparent hover:bg-destructive/10 hover:text-destructive text-sm w-full mt-2 border-t border-sidebar-border rounded-none pt-3"
                >
                  <span>تسجيل الخروج</span>
                  <LogOut className="h-4 w-4" />
                </SidebarMenuButton>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>هل أنت متأكد من رغبتك في تسجيل الخروج؟</AlertDialogTitle>
                  <AlertDialogDescription>
                    سيتم إنهاء جلستك الحالية وسيتعين عليك تسجيل الدخول مرة أخرى للوصول إلى لوحة التحكم.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  <AlertDialogAction onClick={() => logout()} className="bg-destructive hover:bg-destructive/90">
                    تسجيل الخروج
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>
    </div>
  );
}

function SidebarSeparator({ className }: { className?: string }) {
  return <div className={`h-px bg-sidebar-border mx-4 ${className}`} />;
}
