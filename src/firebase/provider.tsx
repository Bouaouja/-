'use client';

import React, { createContext, useContext, ReactNode, useMemo, useState, useEffect, useCallback, DependencyList } from 'react';
import type { Member, Staff, Log, Expense, SectionId } from '@/lib/types';
import { FirebaseApp } from 'firebase/app';
import { Firestore, collection, doc, getDoc, query, serverTimestamp, setDoc, updateDoc, deleteDoc, onSnapshot, getDocs, limit } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from 'firebase/auth';
import { useCollection } from '@/firebase/firestore/use-collection';
import { canAccessSection, DEFAULT_USER_PERMISSIONS } from '@/lib/permissions';

const DEFAULT_SUB_FEE = 120;
const FAKE_EMAIL_DOMAIN = 'buouje.app';
const SYSTEM_START_YEAR = 2025;

function stripUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const clean: Record<string, any> = {};
  Object.keys(obj).forEach((k) => {
    if (obj[k] !== undefined) {
      clean[k] = obj[k];
    }
  });
  return clean as Partial<T>;
}

export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T {
  const memoized = useMemo(factory, deps);
  if (memoized) (memoized as any).__memo = true;
  return memoized;
}

export interface FirebaseContextState {
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null;
  user: User | null;
  activeUser: Staff | null;
  loading: boolean;
  members: Member[];
  staff: Staff[];
  logs: Log[];
  expenses: Expense[];
  warnings: { memberId: string; name: string; monthsSince: number }[];
  subscriptionFees: Record<string, number>;
  maintenanceMode: boolean;
  showLoginPortal: boolean;
  setShowLoginPortal: (show: boolean) => void;
  toggleMaintenance: (status: boolean) => void;
  getSubscriptionFee: (year: string) => number;
  login: (username: string, pass: string) => Promise<{ success: boolean; error?: any }>;
  logout: () => void;
  setSubscriptionFeeForYear: (year: string, fee: number) => void;
  createLog: (type: string, amount?: string) => Promise<void>;
  hasPermission: (sectionId: SectionId) => boolean;
  addMember: (newMember: Omit<Member, 'id'>) => { success: boolean; message: string; memberId?: string };
  updateMember: (updatedMember: Member) => { success: boolean; message: string };
  deleteMember: (memberId: string) => void;
  upsertMemberFromBackup: (member: Member) => void;
  processPayment: (memberId: string, amount: number, paymentDate: string, year: string) => void;
  getMemberStatus: (totalAmount: number, memberJoinYear: string, targetYear?: string, lastPaymentDate?: string, manualCanceled?: boolean) => { 
    year: string; 
    text: string; 
    color: string; 
    amountInYear: number; 
    isFullyPaid: boolean; 
    nextYearCredit: number; 
    lastFullYear: string | null;
    isCanceled: boolean;
  };
  getStats: (yearFilter?: string) => {
    totalMembers: number;
    paidMembers: number;
    unpaidMembers: number;
    totalBalance: number;
    totalExpenses: number;
    netBalance: number;
    remainingForYear: number;
  };
  addStaff: (newStaff: Omit<Staff, 'id' | 'role' | 'pass'> & { pass: string; role?: 'admin' | 'user'; permissions?: SectionId[] }) => Promise<{ success: boolean; message: string; userId?: string }>;
  updateStaff: (updatedStaff: Staff) => void;
  deleteStaff: (staffId: string) => void;
  addExpense: (expense: Omit<Expense, 'id' | 'staffId' | 'staffName' | 'createdAt'>) => void;
  deleteExpense: (expenseId: string) => void;
}

export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: ReactNode; firebaseApp: FirebaseApp; firestore: Firestore; auth: Auth }> = ({ children, firebaseApp, firestore, auth }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [activeUser, setActiveUser] = useState<Staff | null>(null);
  const [isStaffLoading, setIsStaffLoading] = useState(true);
  const [subscriptionFees, setSubscriptionFees] = useState<Record<string, number>>({});
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [showLoginPortal, setShowLoginPortal] = useState(false);

  const membersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'members') : null, [firestore]);
  const staffQuery = useMemoFirebase(() => (firestore && user) ? collection(firestore, 'staff') : null, [firestore, user]);
  const logsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'logs') : null, [firestore]);
  const expensesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'expenses') : null, [firestore]);

  const { data: members } = useCollection<Member>(membersQuery);
  const { data: staff } = useCollection<Staff>(staffQuery);
  const { data: unsortedLogs } = useCollection<Log>(logsQuery);
  const { data: expenses } = useCollection<Expense>(expensesQuery);

  const logs = useMemo(() => {
    return [...(unsortedLogs || [])].sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
  }, [unsortedLogs]);

  useEffect(() => {
    const savedFees = localStorage.getItem('subscription_fees');
    if (savedFees) {
      try { setSubscriptionFees(JSON.parse(savedFees)); } catch (e) { setSubscriptionFees({}); }
    }
    
    if (firestore) {
      const settingsDoc = doc(firestore, 'settings', 'app');
      const unsubSettings = onSnapshot(settingsDoc, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setMaintenanceMode(data.maintenanceMode || false);
          if (data.subscriptionFees && typeof data.subscriptionFees === 'object') {
            setSubscriptionFees(data.subscriptionFees);
            try { localStorage.setItem('subscription_fees', JSON.stringify(data.subscriptionFees)); } catch {}
          }
        }
      }, () => {});
      return () => unsubSettings();
    }
  }, [firestore]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthLoading(false);
      if (firebaseUser) setShowLoginPortal(false);
    });
    return () => unsubscribe();
  }, [auth]);

  useEffect(() => {
    const fetchStaffProfile = async () => {
      if (user && firestore) {
        setIsStaffLoading(true);
        try {
          const staffDoc = await getDoc(doc(firestore, 'staff', user.uid));
          if (staffDoc.exists()) setActiveUser({ ...staffDoc.data(), id: staffDoc.id } as Staff);
        } catch (e) {}
        setIsStaffLoading(false);
      } else {
        setActiveUser(null);
        setIsStaffLoading(false);
      }
    };
    fetchStaffProfile();
  }, [user, firestore]);

  // Keep activeUser synced if staff list updates
  useEffect(() => {
    if (user && staff && staff.length > 0) {
      const me = staff.find((s) => s.id === user.uid);
      if (me) setActiveUser(me);
    }
  }, [user, staff]);

  const toggleMaintenance = useCallback((status: boolean) => {
    if (firestore) setDoc(doc(firestore, 'settings', 'app'), { maintenanceMode: status }, { merge: true }).catch(() => {});
  }, [firestore]);

  const getSubscriptionFee = useCallback((year: string) => {
    return subscriptionFees[year] || DEFAULT_SUB_FEE;
  }, [subscriptionFees]);

  const hasPermission = useCallback((sectionId: SectionId) => {
    return canAccessSection(activeUser, sectionId);
  }, [activeUser]);

  const getMemberStatus = useCallback((totalAmount: number, memberJoinYear: string, targetYear?: string, lastPaymentDate?: string, manualCanceled?: boolean) => {
    const startY = parseInt(memberJoinYear, 10) || SYSTEM_START_YEAR;
    const evaluationYear = targetYear ? parseInt(targetYear, 10) : Math.max(SYSTEM_START_YEAR, new Date().getFullYear());
    
    const isCanceled = Boolean(manualCanceled);

    if (startY > evaluationYear) {
      return { year: evaluationYear.toString(), text: "غير منضم بعد", color: "text-muted-foreground", amountInYear: 0, isFullyPaid: false, nextYearCredit: 0, lastFullYear: null, isCanceled: false };
    }

    let requiredUntilEvaluationYear = 0;
    let prevYearsRequired = 0;
    for (let y = startY; y <= evaluationYear; y++) {
      const yearFee = getSubscriptionFee(y.toString());
      requiredUntilEvaluationYear += yearFee;
      if (y < evaluationYear) prevYearsRequired += yearFee;
    }
    
    const isFullyPaidForYear = totalAmount >= requiredUntilEvaluationYear;
    let cumulativePaid = 0;
    let lastPaidYearNum: number | null = null;
    for (let y = startY; y <= 2125; y++) {
      const yearFee = getSubscriptionFee(y.toString());
      if (totalAmount >= cumulativePaid + yearFee) {
        cumulativePaid += yearFee;
        lastPaidYearNum = y;
      } else break;
    }
    
    const statusText = isCanceled ? "اشتراك ملغي ⚠️" : (isFullyPaidForYear ? "مسدد ✅" : (totalAmount > prevYearsRequired ? "دفع جزئي ⚠️" : "غير مسدد ❌"));
    const statusColor = isCanceled ? "text-destructive font-bold underline" : (isFullyPaidForYear ? "text-secondary" : (totalAmount > prevYearsRequired ? "text-yellow-500" : "text-destructive"));

    const currentYearFee = getSubscriptionFee(evaluationYear.toString());
    const amountInYear = Math.max(0, Math.min(currentYearFee, totalAmount - prevYearsRequired));

    return { 
      year: evaluationYear.toString(), text: statusText, color: statusColor, amountInYear, isFullyPaid: isFullyPaidForYear, 
      nextYearCredit: Math.max(0, totalAmount - requiredUntilEvaluationYear), lastFullYear: lastPaidYearNum ? lastPaidYearNum.toString() : null, isCanceled 
    };
  }, [getSubscriptionFee]);

  const warnings = useMemo(() => {
    const mems = members || [];
    return mems.map(m => {
      if (m.isCanceled || !m.paymentDate) return null;
      try {
        const lastPay = new Date(m.paymentDate);
        const now = new Date();
        const diffMonths = (now.getTime() - lastPay.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
        if (diffMonths >= 5) {
          return {
            memberId: m.id,
            name: m.name,
            monthsSince: Math.floor(diffMonths)
          };
        }
      } catch (e) {}
      return null;
    }).filter((w): w is { memberId: string; name: string; monthsSince: number } => w !== null);
  }, [members]);

  const createLog = useCallback(async (type: string, amount: string = '') => {
    if (!firestore) return;
    try {
      const logRef = doc(collection(firestore, 'logs'));
      await setDoc(logRef, {
        id: logRef.id,
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        type,
        userName: activeUser?.name || 'موظف',
        userId: activeUser?.id || '',
        amount,
        createdAt: serverTimestamp()
      });
    } catch {}
  }, [firestore, activeUser]);

  const getStats = useCallback((yearFilter?: string) => {
    const allMembers = members || [];
    const exps = expenses || [];
    const targetY = yearFilter ? parseInt(yearFilter, 10) : Math.max(SYSTEM_START_YEAR, new Date().getFullYear());
    
    const pool = allMembers.filter(m => (parseInt(m.year, 10) || SYSTEM_START_YEAR) <= targetY);
    let paidCount = 0, totalCollectedForYear = 0;
    pool.forEach(m => {
      const status = getMemberStatus(m.amount, m.year, targetY.toString(), m.paymentDate, m.isCanceled);
      if (status.isFullyPaid) paidCount++;
      totalCollectedForYear += status.amountInYear;
    });

    const totalRevenue = allMembers.reduce((sum, m) => sum + m.amount, 0);
    const totalExp = exps.reduce((sum, e) => sum + e.amount, 0);
    const expectedForYear = pool.length * getSubscriptionFee(targetY.toString());

    return { 
      totalMembers: pool.length, paidMembers: paidCount, unpaidMembers: pool.length - paidCount, 
      totalBalance: totalRevenue, totalExpenses: totalExp,
      netBalance: totalRevenue - totalExp, remainingForYear: Math.max(0, expectedForYear - totalCollectedForYear)
    };
  }, [members, expenses, getMemberStatus, getSubscriptionFee]);

  const value: FirebaseContextState = {
    firebaseApp, firestore, auth, user, activeUser, loading: Boolean(isAuthLoading || (user && isStaffLoading)),
    members: members || [], staff: staff || [], logs: logs || [], expenses: expenses || [],
    subscriptionFees, maintenanceMode, toggleMaintenance,
    getSubscriptionFee, showLoginPortal, setShowLoginPortal, warnings,
    getMemberStatus, getStats, createLog, hasPermission,
    logout: () => signOut(auth),
    login: async (u: string, p: string) => {
      try { await signInWithEmailAndPassword(auth, `${u.toLowerCase()}@${FAKE_EMAIL_DOMAIN}`, p); return { success: true }; }
      catch (e) { return { success: false, error: e }; }
    },
    setSubscriptionFeeForYear: (y: string, f: number) => { 
      const n = { ...subscriptionFees, [y]: f };
      setSubscriptionFees(n);
      localStorage.setItem('subscription_fees', JSON.stringify(n));
      if (firestore && activeUser?.role === 'admin') {
        setDoc(doc(firestore, 'settings', 'app'), { subscriptionFees: n }, { merge: true }).catch(() => {});
      }
      createLog(`⚙️ تعديل رسم الاشتراك السنوي لعام ${y}`, `${f} د.ل`);
    },
    addMember: (m: Omit<Member, 'id'>) => {
      if (members?.some(x => x.name.trim() === m.name.trim())) return { success: false, message: "الاسم مسجل مسبقاً" };
      if (!firestore) return { success: false, message: "خطأ في الاتصال" };
      const id = doc(collection(firestore, 'members')).id;
      const seqNum = (members?.length || 0) + 1;
      const defaultNum = m.memberNumber || `BW-${m.year || SYSTEM_START_YEAR}-${String(seqNum).padStart(4, '0')}`;
      const payload = stripUndefined({
        ...m,
        id,
        memberNumber: defaultNum,
        isCanceled: Boolean(m.isCanceled),
        paymentDate: m.paymentDate || (m.amount > 0 ? new Date().toISOString() : undefined),
      });
      setDoc(doc(firestore, 'members', id), payload);
      createLog(`➕ إضافة عضو جديد: ${m.name}`, m.amount > 0 ? `${m.amount} د.ل` : '');
      return { success: true, message: "تمت إضافة العضو بنجاح", memberId: id };
    },
    updateMember: (m: Member) => { 
      if (firestore) {
        updateDoc(doc(firestore, 'members', m.id), stripUndefined({ ...m, isCanceled: Boolean(m.isCanceled) })); 
        createLog(`📝 تعديل بيانات العضو: ${m.name}${m.isCanceled ? ' (اشتراك ملغي)' : ''}`);
      }
      return { success: true, message: "تم التعديل" }; 
    },
    deleteMember: (id: string) => {
      if (firestore) {
        const m = members?.find(x => x.id === id);
        deleteDoc(doc(firestore, 'members', id));
        createLog(`🗑️ حذف العضو: ${m?.name || 'مجهول'}`);
      }
    },
    upsertMemberFromBackup: (m: Member) => {
      if (firestore && m.id) {
        setDoc(doc(firestore, 'members', m.id), stripUndefined(m), { merge: true }).catch(() => {});
      }
    },
    processPayment: (id: string, a: number, d: string, y: string) => {
      const m = members?.find(x => x.id === id);
      if (m && firestore) {
        updateDoc(doc(firestore, 'members', id), { amount: m.amount + a, paymentDate: new Date().toISOString() });
        createLog(`💰 دفع اشتراك: ${m.name} لعام ${y}`, `${a} د.ل`);
      }
    },
    addStaff: async (s: any) => {
      if (!firestore) return { success: false, message: "خطأ في الاتصال" };
      try {
        const snap = await getDocs(query(collection(firestore, 'staff'), limit(1)));
        const role = s.role || (snap.empty ? 'admin' : 'user');
        const permissions = role === 'admin' ? undefined : (s.permissions || DEFAULT_USER_PERMISSIONS);
        const cred = await createUserWithEmailAndPassword(auth, `${s.user.toLowerCase()}@${FAKE_EMAIL_DOMAIN}`, s.pass);
        await setDoc(doc(firestore, 'staff', cred.user.uid), stripUndefined({ id: cred.user.uid, name: s.name, user: s.user, role, permissions }));
        createLog(`👤 إضافة موظف جديد: ${s.name} (${role})`);
        return { success: true, message: "تمت الإضافة بنجاح", userId: cred.user.uid };
      } catch (e: any) { return { success: false, message: e.message }; }
    },
    updateStaff: (s: Staff) => {
      if (firestore) {
        updateDoc(doc(firestore, 'staff', s.id), stripUndefined({ name: s.name, user: s.user, role: s.role, permissions: s.permissions }));
        createLog(`📝 تحديث بيانات وصلاحيات الموظف: ${s.name}`);
      }
    },
    deleteStaff: (id: string) => {
      if (firestore) {
        const s = staff?.find(x => x.id === id);
        deleteDoc(doc(firestore, 'staff', id));
        createLog(`🗑️ حذف حساب الموظف: ${s?.name || 'مجهول'}`);
      }
    },
    addExpense: (e: any) => {
      if (!firestore) return;
      const r = doc(collection(firestore, 'expenses'));
      setDoc(r, stripUndefined({ ...e, id: r.id, staffId: activeUser?.id || '', staffName: activeUser?.name || 'موظف', createdAt: serverTimestamp() }));
      createLog(`💸 تسجيل مصروف: ${e.title}`, `${e.amount} د.ل`);
    },
    deleteExpense: (id: string) => {
      if (firestore) {
        const e = expenses?.find(x => x.id === id);
        deleteDoc(doc(firestore, 'expenses', id));
        createLog(`🗑️ حذف مصروف: ${e?.title || 'مجهول'}`);
      }
    }
  };

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error('useFirebase error');
  return context;
};
