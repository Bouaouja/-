export type SectionId =
  | 'live-dashboard'
  | 'search'
  | 'add-member'
  | 'edit'
  | 'membership-requests'
  | 'member-profile'
  | 'membership-cards'
  | 'families-branches'
  | 'attendance'
  | 'complaints'
  | 'meetings'
  | 'archive'
  | 'decisions'
  | 'staff'
  | 'treasury'
  | 'revenues'
  | 'expenses'
  | 'debts'
  | 'vouchers'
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

export interface MembershipRequest {
  id: string;
  name: string;
  phone: string;
  familyName: string;
  branchName: string;
  nationalId?: string;
  birthDate?: string;
  requestedYear: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface FamilyBranch {
  id: string;
  type: 'family' | 'branch';
  name: string;
  parentBranch?: string;
  headName: string;
  phone?: string;
  notes?: string;
  createdAt: string;
}

export interface AttendanceEntry {
  memberId: string;
  memberName: string;
  status: 'present' | 'absent' | 'excused';
}

export interface AttendanceRecord {
  id: string;
  eventTitle: string;
  eventType: 'general_assembly' | 'board_meeting' | 'tribal_meeting' | 'activity';
  date: string;
  attendees: AttendanceEntry[];
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  senderName: string;
  phone?: string;
  type: 'complaint' | 'suggestion';
  subject: string;
  details: string;
  status: 'open' | 'in_progress' | 'resolved';
  reply?: string;
  repliedBy?: string;
  createdAt: string;
}

export interface MeetingMinute {
  id: string;
  meetingNumber: string;
  title: string;
  date: string;
  time: string;
  location: string;
  chairperson: string;
  attendeesText: string;
  agenda: string;
  decisionsSummary: string;
  createdBy: string;
  createdAt: string;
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

export interface Voucher {
  id: string;
  voucherNumber: string;
  type: 'receipt' | 'payment';
  partyName: string;
  memberId?: string;
  amount: number;
  date: string;
  paymentMethod: 'cash' | 'bank_transfer' | 'check';
  description: string;
  staffName: string;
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
