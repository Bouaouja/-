export type SectionId =
  | 'live-dashboard'
  | 'search'
  | 'add-member'
  | 'edit'
  | 'archive'
  | 'decisions'
  | 'staff'
  | 'treasury'
  | 'revenues'
  | 'expenses'
  | 'debts'
  | 'subscriptions'
  | 'payment'
  | 'member-statement'
  | 'budget'
  | 'profit-report'
  | 'financial-ledger'
  | 'reports'
  | 'paid-report'
  | 'ai-assistant'
  | 'messages'
  | 'subscription-alerts'
  | 'backup'
  | 'audit-log';

export interface Member {
  id: string;
  name: string;
  amount: number;
  phone: string;
  year: string;
  paymentDate?: string;
  isCanceled?: boolean;
  memberNumber?: string;
  familyName?: string;
  branchName?: string;
  nationalId?: string;
  birthDate?: string;
  notes?: string;
  monthlyFee?: number;
}

export interface Staff {
  id: string;
  name: string;
  user: string;
  pass?: string;
  role: 'admin' | 'user';
  permissions?: SectionId[];
}

export interface Log {
  id: string;
  time: string;
  type: string;
  userName: string;
  userId?: string;
  amount: string;
  createdAt: any;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  date: string;
  category?: string;
  staffId: string;
  staffName: string;
  createdAt: any;
}

export interface ArchiveDocument {
  id: string;
  docNumber: string;
  title: string;
  category: 'decisions' | 'contracts' | 'financial' | 'correspondence' | 'charter' | 'other';
  date: string;
  notes?: string;
  fileName?: string;
  fileDataUrl?: string;
  externalUrl?: string;
  uploadedBy: string;
  createdAt: string;
}

export interface AdminDecision {
  id: string;
  decisionNumber: string;
  title: string;
  date: string;
  body: string;
  status: 'active' | 'canceled' | 'archived';
  issuedBy: string;
  createdAt: string;
}

export interface RevenueEntry {
  id: string;
  title: string;
  category: 'donations' | 'grants' | 'investments' | 'other';
  amount: number;
  date: string;
  sourceName: string;
  notes?: string;
  staffName: string;
  createdAt: string;
}

export interface DebtRecord {
  id: string;
  memberId: string;
  memberName: string;
  title: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: 'unpaid' | 'partial' | 'paid';
  notes?: string;
  createdBy: string;
  createdAt: string;
}


export interface BudgetItem {
  id: string;
  year: string;
  category: string;
  type: 'revenue' | 'expense';
  plannedAmount: number;
  notes?: string;
}

export interface SubscriptionPlanConfig {
  defaultMonthlyFee: number;
  billingCycle: 'monthly' | 'annual';
  dueDayOfMonth: number;
  openingTreasuryBalance: number;
}

export interface AlertSettings {
  enabled: boolean;
  graceMonths: number;
  reminderDayOfMonth: number;
  autoMessageTemplate: string;
}

export interface BackupSnapshotMeta {
  id: string;
  createdAt: string;
  label: string;
  trigger: 'manual' | 'auto';
  membersCount: number;
  sizeBytes: number;
  payloadJson?: string;
}
