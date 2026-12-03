'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import type {
  SectionId,
  ArchiveDocument,
  AdminDecision,
  RevenueEntry,
  DebtRecord,
  BudgetItem,
  SubscriptionPlanConfig,
  AlertSettings,
  BackupSnapshotMeta,
} from '@/lib/types';

export interface AssociationModulesData {
  archiveDocs: ArchiveDocument[];
  decisions: AdminDecision[];
  revenues: RevenueEntry[];
  debts: DebtRecord[];
  budgets: BudgetItem[];
  subscriptionPlan: SubscriptionPlanConfig;
  alertSettings: AlertSettings;
}

const DEFAULT_SUBSCRIPTION_PLAN: SubscriptionPlanConfig = {
  defaultMonthlyFee: 10,
  billingCycle: 'annual',
  dueDayOfMonth: 1,
  openingTreasuryBalance: 0,
};

const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  enabled: true,
  graceMonths: 5,
  reminderDayOfMonth: 1,
  autoMessageTemplate:
    'السلام عليكم {الاسم}، نود تذكيركم بموعد سداد اشتراك جمعية آل بوعوجة لعام {السنة}. المبلغ المسدد حتى الآن: {المبلغ} د.ل. شاكرين تعاونكم.',
};

const LS_KEY = 'buouje_association_modules_v1';
const LS_BACKUP_HISTORY_KEY = 'buouje_backup_history_v1';
const LS_AUTO_BACKUP_KEY = 'buouje_auto_backup_cfg_v1';

interface AutoBackupConfig {
  enabled: boolean;
  intervalHours: number;
  lastBackupAt: string | null;
}

interface AssociationContextValue extends AssociationModulesData {
  activeSection: SectionId;
  setActiveSection: (s: SectionId) => void;
  selectedMemberId: string | null;
  setSelectedMemberId: (id: string | null) => void;
  openMemberStatement: (memberId: string) => void;

  // Archive
  addArchiveDoc: (d: Omit<ArchiveDocument, 'id' | 'createdAt' | 'uploadedBy'>) => void;
  deleteArchiveDoc: (id: string) => void;

  // Decisions
  addDecision: (d: Omit<AdminDecision, 'id' | 'createdAt' | 'issuedBy'>) => void;
  updateDecisionStatus: (id: string, status: AdminDecision['status']) => void;
  deleteDecision: (id: string) => void;

  // Revenues
  addRevenue: (r: Omit<RevenueEntry, 'id' | 'createdAt' | 'staffName'>) => void;
  deleteRevenue: (id: string) => void;

  // Debts
  addDebt: (d: Omit<DebtRecord, 'id' | 'createdAt' | 'createdBy' | 'status'>) => void;
  recordDebtPayment: (id: string, payAmount: number) => void;
  deleteDebt: (id: string) => void;

  // Budgets
  addBudgetItem: (b: Omit<BudgetItem, 'id'>) => void;
  deleteBudgetItem: (id: string) => void;

  // Subscription plan & alerts
  updateSubscriptionPlan: (plan: Partial<SubscriptionPlanConfig>) => void;
  updateAlertSettings: (cfg: Partial<AlertSettings>) => void;

  // Backups
  backupHistory: BackupSnapshotMeta[];
  autoBackupConfig: AutoBackupConfig;
  setAutoBackupConfig: (cfg: Partial<AutoBackupConfig>) => void;
  createBackupNow: (trigger?: 'manual' | 'auto', label?: string) => BackupSnapshotMeta;
  restoreFromBackupJson: (jsonText: string) => { success: boolean; message: string };
  deleteBackupSnapshot: (id: string) => void;
}

const AssociationContext = createContext<AssociationContextValue | undefined>(undefined);

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AssociationProvider({ children }: { children: ReactNode }) {
  const { firestore, activeUser, members, expenses, subscriptionFees, createLog, upsertMemberFromBackup, setSubscriptionFeeForYear } = useFirebase();

  const [activeSection, setActiveSection] = useState<SectionId>('live-dashboard');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const [data, setData] = useState<AssociationModulesData>({
    archiveDocs: [],
    decisions: [],
    revenues: [],
    debts: [],
    budgets: [],
    subscriptionPlan: DEFAULT_SUBSCRIPTION_PLAN,
    alertSettings: DEFAULT_ALERT_SETTINGS,
  });

  const [backupHistory, setBackupHistory] = useState<BackupSnapshotMeta[]>([]);
  const [autoBackupConfig, setAutoBackupConfigState] = useState<AutoBackupConfig>({
    enabled: true,
    intervalHours: 24,
    lastBackupAt: null,
  });

  // Load localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setData((prev) => ({
          ...prev,
          ...parsed,
          subscriptionPlan: { ...DEFAULT_SUBSCRIPTION_PLAN, ...(parsed.subscriptionPlan || {}) },
          alertSettings: { ...DEFAULT_ALERT_SETTINGS, ...(parsed.alertSettings || {}) },
        }));
      }
    } catch {}

    try {
      const rawHistory = localStorage.getItem(LS_BACKUP_HISTORY_KEY);
      if (rawHistory) setBackupHistory(JSON.parse(rawHistory));
    } catch {}

    try {
      const rawCfg = localStorage.getItem(LS_AUTO_BACKUP_KEY);
      if (rawCfg) setAutoBackupConfigState((prev) => ({ ...prev, ...JSON.parse(rawCfg) }));
    } catch {}
  }, []);

  // Safe Firestore listener on settings/modules_v1
  useEffect(() => {
    if (!firestore) return;
    const modDoc = doc(firestore, 'settings', 'modules_v1');
    const unsub = onSnapshot(
      modDoc,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.data() as Partial<AssociationModulesData>;
          setData((prev) => {
            const merged: AssociationModulesData = {
              ...prev,
              ...remote,
              subscriptionPlan: { ...DEFAULT_SUBSCRIPTION_PLAN, ...(remote.subscriptionPlan || prev.subscriptionPlan) },
              alertSettings: { ...DEFAULT_ALERT_SETTINGS, ...(remote.alertSettings || prev.alertSettings) },
            };
            try {
              localStorage.setItem(LS_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      },
      () => {
        // Ignore read error silently
      }
    );
    return () => unsub();
  }, [firestore]);

  const persistData = useCallback(
    (updater: (prev: AssociationModulesData) => AssociationModulesData) => {
      setData((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(LS_KEY, JSON.stringify(next));
        } catch {}
        if (firestore && activeUser?.role === 'admin') {
          setDoc(doc(firestore, 'settings', 'modules_v1'), next, { merge: true }).catch(() => {});
        }
        return next;
      });
    },
    [firestore, activeUser]
  );

  const openMemberStatement = useCallback((memberId: string) => {
    setSelectedMemberId(memberId);
    setActiveSection('member-statement');
  }, []);

  const addArchiveDoc = useCallback(
    (d: Omit<ArchiveDocument, 'id' | 'createdAt' | 'uploadedBy'>) => {
      const item: ArchiveDocument = {
        ...d,
        id: uid('doc'),
        uploadedBy: activeUser?.name || 'موظف',
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        archiveDocs: [item, ...prev.archiveDocs],
      }));
      createLog(`🗂️ أرشفة مستند: ${d.title}`);
    },
    [persistData, activeUser, createLog]
  );

  const deleteArchiveDoc = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        archiveDocs: prev.archiveDocs.filter((d) => d.id !== id),
      }));
    },
    [persistData]
  );

  const addDecision = useCallback(
    (d: Omit<AdminDecision, 'id' | 'createdAt' | 'issuedBy'>) => {
      const item: AdminDecision = {
        ...d,
        id: uid('dec'),
        issuedBy: activeUser?.name || 'مجلس الإدارة',
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        decisions: [item, ...prev.decisions],
      }));
      createLog(`📜 إصدار قرار إداري رقم ${d.decisionNumber}: ${d.title}`);
    },
    [persistData, activeUser, createLog]
  );

  const updateDecisionStatus = useCallback(
    (id: string, status: AdminDecision['status']) => {
      persistData((prev) => ({
        ...prev,
        decisions: prev.decisions.map((d) => (d.id === id ? { ...d, status } : d)),
      }));
    },
    [persistData]
  );

  const deleteDecision = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        decisions: prev.decisions.filter((d) => d.id !== id),
      }));
    },
    [persistData]
  );

  const addRevenue = useCallback(
    (r: Omit<RevenueEntry, 'id' | 'createdAt' | 'staffName'>) => {
      const item: RevenueEntry = {
        ...r,
        id: uid('rev'),
        staffName: activeUser?.name || 'موظف',
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        revenues: [item, ...prev.revenues],
      }));
      createLog(`💵 تسجيل وارد/إيراد: ${r.title}`, `${r.amount} د.ل`);
    },
    [persistData, activeUser, createLog]
  );

  const deleteRevenue = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        revenues: prev.revenues.filter((r) => r.id !== id),
      }));
    },
    [persistData]
  );

  const addDebt = useCallback(
    (d: Omit<DebtRecord, 'id' | 'createdAt' | 'createdBy' | 'status'>) => {
      const status: DebtRecord['status'] =
        d.paidAmount >= d.amount ? 'paid' : d.paidAmount > 0 ? 'partial' : 'unpaid';
      const item: DebtRecord = {
        ...d,
        id: uid('dbt'),
        status,
        createdBy: activeUser?.name || 'موظف',
        createdAt: new Date().toISOString(),
      };
      persistData((prev) => ({
        ...prev,
        debts: [item, ...prev.debts],
      }));
      createLog(`📒 تسجيل دين/مستحق على ${d.memberName}`, `${d.amount} د.ل`);
    },
    [persistData, activeUser, createLog]
  );

  const recordDebtPayment = useCallback(
    (id: string, payAmount: number) => {
      const target = data.debts.find((d) => d.id === id);
      if (!target || payAmount <= 0) return;
      const nextPaid = Math.min(target.amount, target.paidAmount + payAmount);
      const nextStatus: DebtRecord['status'] =
        nextPaid >= target.amount ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';

      persistData((prev) => ({
        ...prev,
        debts: prev.debts.map((d) =>
          d.id === id ? { ...d, paidAmount: nextPaid, status: nextStatus } : d
        ),
      }));
      createLog(`💳 سداد مستحق من ${target.memberName}`, `${payAmount} د.ل`);
    },
    [data.debts, persistData, createLog]
  );

  const deleteDebt = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        debts: prev.debts.filter((d) => d.id !== id),
      }));
    },
    [persistData]
  );

  const addBudgetItem = useCallback(
    (b: Omit<BudgetItem, 'id'>) => {
      const item: BudgetItem = { ...b, id: uid('bdg') };
      persistData((prev) => ({
        ...prev,
        budgets: [item, ...prev.budgets],
      }));
      createLog(`📊 إضافة بند ميزانية لعام ${b.year}: ${b.category}`, `${b.plannedAmount} د.ل`);
    },
    [persistData, createLog]
  );

  const deleteBudgetItem = useCallback(
    (id: string) => {
      persistData((prev) => ({
        ...prev,
        budgets: prev.budgets.filter((b) => b.id !== id),
      }));
    },
    [persistData]
  );

  const updateSubscriptionPlan = useCallback(
    (plan: Partial<SubscriptionPlanConfig>) => {
      persistData((prev) => ({
        ...prev,
        subscriptionPlan: { ...prev.subscriptionPlan, ...plan },
      }));
      createLog(`⚙️ تحديث إعدادات خطط الاشتراكات والصندوق`);
    },
    [persistData, createLog]
  );

  const updateAlertSettings = useCallback(
    (cfg: Partial<AlertSettings>) => {
      persistData((prev) => ({
        ...prev,
        alertSettings: { ...prev.alertSettings, ...cfg },
      }));
    },
    [persistData]
  );

  const setAutoBackupConfig = useCallback((cfg: Partial<AutoBackupConfig>) => {
    setAutoBackupConfigState((prev) => {
      const next = { ...prev, ...cfg };
      try {
        localStorage.setItem(LS_AUTO_BACKUP_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const createBackupNow = useCallback(
    (trigger: 'manual' | 'auto' = 'manual', label?: string): BackupSnapshotMeta => {
      const payload = {
        exportedAt: new Date().toISOString(),
        version: '2.0',
        members,
        expenses,
        subscriptionFees,
        modules: data,
      };
      const jsonStr = JSON.stringify(payload);
      const snap: BackupSnapshotMeta = {
        id: uid('bkp'),
        createdAt: new Date().toISOString(),
        label: label || (trigger === 'auto' ? 'نسخة احتياطية تلقائية' : 'نسخة احتياطية يدوية'),
        trigger,
        membersCount: members.length,
        sizeBytes: new Blob([jsonStr]).size,
        payloadJson: jsonStr,
      };

      setBackupHistory((prev) => {
        const next = [snap, ...prev].slice(0, 10);
        try {
          localStorage.setItem(LS_BACKUP_HISTORY_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      setAutoBackupConfig({ lastBackupAt: snap.createdAt });
      if (trigger === 'manual') {
        createLog(`💾 إنشاء نسخة احتياطية كاملة (${members.length} عضو)`);
      }
      return snap;
    },
    [members, expenses, subscriptionFees, data, setAutoBackupConfig, createLog]
  );

  const deleteBackupSnapshot = useCallback((id: string) => {
    setBackupHistory((prev) => {
      const next = prev.filter((b) => b.id !== id);
      try {
        localStorage.setItem(LS_BACKUP_HISTORY_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const restoreFromBackupJson = useCallback(
    (jsonText: string): { success: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object') {
          return { success: false, message: 'صيغة ملف النسخة الاحتياطية غير صالحة.' };
        }
        if (parsed.modules) {
          persistData((prev) => ({ ...prev, ...parsed.modules }));
        }
        if (parsed.subscriptionFees && typeof parsed.subscriptionFees === 'object') {
          Object.entries(parsed.subscriptionFees).forEach(([y, f]) => {
            if (typeof f === 'number') setSubscriptionFeeForYear(y, f);
          });
        }
        if (Array.isArray(parsed.members)) {
          parsed.members.forEach((m: any) => {
            if (m && m.id && m.name) upsertMemberFromBackup(m);
          });
        }
        createLog(`♻️ استعادة بيانات من نسخة احتياطية`);
        return { success: true, message: 'تمت استعادة البيانات والنسخة الاحتياطية بنجاح.' };
      } catch {
        return { success: false, message: 'تعذر قراءة ملف JSON؛ تأكد من سلامة الملف.' };
      }
    },
    [persistData, setSubscriptionFeeForYear, upsertMemberFromBackup, createLog]
  );

  // Automatic background backup check when enabled
  useEffect(() => {
    if (!activeUser || !autoBackupConfig.enabled || members.length === 0) return;
    const now = Date.now();
    const last = autoBackupConfig.lastBackupAt ? new Date(autoBackupConfig.lastBackupAt).getTime() : 0;
    const intervalMs = (autoBackupConfig.intervalHours || 24) * 3600 * 1000;
    if (now - last >= intervalMs) {
      createBackupNow('auto', 'نسخة تلقائية مجدولة');
    }
  }, [activeUser, autoBackupConfig.enabled, autoBackupConfig.intervalHours, autoBackupConfig.lastBackupAt, members.length, createBackupNow]);

  const value: AssociationContextValue = {
    ...data,
    activeSection,
    setActiveSection,
    selectedMemberId,
    setSelectedMemberId,
    openMemberStatement,
    addArchiveDoc,
    deleteArchiveDoc,
    addDecision,
    updateDecisionStatus,
    deleteDecision,
    addRevenue,
    deleteRevenue,
    addDebt,
    recordDebtPayment,
    deleteDebt,
    addBudgetItem,
    deleteBudgetItem,
    updateSubscriptionPlan,
    updateAlertSettings,
    backupHistory,
    autoBackupConfig,
    setAutoBackupConfig,
    createBackupNow,
    restoreFromBackupJson,
    deleteBackupSnapshot,
  };

  return <AssociationContext.Provider value={value}>{children}</AssociationContext.Provider>;
}

export function useAssociation() {
  const ctx = useContext(AssociationContext);
  if (!ctx) throw new Error('useAssociation must be used inside AssociationProvider');
  return ctx;
}
