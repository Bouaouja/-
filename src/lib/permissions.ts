import type { SectionId, Staff } from './types';

export type SectionGroup = 'smart' | 'admin' | 'finance' | 'system';

export interface SectionDefinition {
  id: SectionId;
  label: string;
  group: SectionGroup;
  adminOnly?: boolean;
  defaultForUser?: boolean;
}

export const SECTION_GROUPS: { id: SectionGroup; title: string }[] = [
  { id: 'smart', title: 'المؤشرات والأقسام الذكية' },
  { id: 'admin', title: 'الأقسام الإدارية' },
  { id: 'finance', title: 'الأقسام المالية' },
  { id: 'system', title: 'النظام والرقابة والصلاحيات' },
];

export const ALL_SECTIONS: SectionDefinition[] = [
  // المؤشرات والأقسام الذكية
  { id: 'live-dashboard', label: 'لوحة المؤشرات المباشرة', group: 'smart', defaultForUser: true },
  { id: 'ai-assistant', label: 'المساعد الإداري الذكي', group: 'smart', defaultForUser: true },
  { id: 'messages', label: 'رسائل جماعية (SMS / واتساب)', group: 'smart', defaultForUser: true },
  { id: 'subscription-alerts', label: 'إشعارات مواعيد الاشتراكات', group: 'smart', defaultForUser: true },

  // الأقسام الإدارية
  { id: 'search', label: 'بحث واستعلام عن عضو', group: 'admin', defaultForUser: true },
  { id: 'add-member', label: 'إضافة عضو جديد', group: 'admin', defaultForUser: true },
  { id: 'edit', label: 'تعديل بيانات الأعضاء', group: 'admin', defaultForUser: true },
  { id: 'membership-requests', label: 'طلبات العضوية الجديدة', group: 'admin', defaultForUser: true },
  { id: 'member-profile', label: 'الملف الشخصي للأعضاء', group: 'admin', defaultForUser: true },
  { id: 'membership-cards', label: 'أرقام العضوية والبطاقات', group: 'admin', defaultForUser: true },
  { id: 'families-branches', label: 'بيانات العائلات والفروع', group: 'admin', defaultForUser: true },
  { id: 'attendance', label: 'سجل الحضور والغياب', group: 'admin', defaultForUser: true },
  { id: 'complaints', label: 'الشكاوى والاقتراحات', group: 'admin', defaultForUser: true },
  { id: 'meetings', label: 'الاجتماعات والمحاضر', group: 'admin', defaultForUser: true },
  { id: 'archive', label: 'الأرشيف والمستندات', group: 'admin', defaultForUser: true },
  { id: 'decisions', label: 'سجل القرارات الإدارية', group: 'admin', defaultForUser: true },

  // الأقسام المالية
  { id: 'treasury', label: 'صندوق الجمعية', group: 'finance', defaultForUser: true },
  { id: 'payment', label: 'دفع اشتراك عضو', group: 'finance', defaultForUser: true },
  { id: 'subscriptions', label: 'الاشتراكات الشهرية والسنوية', group: 'finance', defaultForUser: true },
  { id: 'revenues', label: 'الإيرادات والواردات', group: 'finance', defaultForUser: true },
  { id: 'expenses', label: 'المصروفات', group: 'finance', defaultForUser: true },
  { id: 'debts', label: 'سجل الديون والمستحقات', group: 'finance', defaultForUser: true },
  { id: 'vouchers', label: 'إيصالات القبض والصرف', group: 'finance', defaultForUser: true },
  { id: 'member-statement', label: 'كشف حساب لكل عضو', group: 'finance', defaultForUser: true },
  { id: 'budget', label: 'الميزانية السنوية', group: 'finance', defaultForUser: true },
  { id: 'profit-report', label: 'تقرير الأرباح والمصروفات', group: 'finance', defaultForUser: true },
  { id: 'financial-ledger', label: 'سجل العمليات المالية', group: 'finance', defaultForUser: true },
  { id: 'reports', label: 'التقارير المالية والإحصائية', group: 'finance', defaultForUser: true },
  { id: 'paid-report', label: 'طباعة الكشف (PDF / Excel)', group: 'finance', defaultForUser: true },

  // النظام والرقابة والصلاحيات
  { id: 'staff', label: 'إدارة صلاحيات المستخدمين', group: 'system', adminOnly: true, defaultForUser: false },
  { id: 'audit-log', label: 'سجل مراقبة العمليات', group: 'system', defaultForUser: true },
  { id: 'backup', label: 'النسخ الاحتياطي للبيانات', group: 'system', adminOnly: true, defaultForUser: false },
];

export const DEFAULT_USER_PERMISSIONS: SectionId[] = ALL_SECTIONS
  .filter((s) => s.defaultForUser)
  .map((s) => s.id);

export function canAccessSection(staff: Staff | null | undefined, sectionId: SectionId): boolean {
  if (!staff) return false;
  if (staff.role === 'admin') return true;
  const def = ALL_SECTIONS.find((s) => s.id === sectionId);
  if (def?.adminOnly) return false;
  if (Array.isArray(staff.permissions) && staff.permissions.length > 0) {
    return staff.permissions.includes(sectionId);
  }
  return Boolean(def?.defaultForUser);
}
