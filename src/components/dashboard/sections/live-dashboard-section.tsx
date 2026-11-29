'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  Activity,
  Users,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Bot,
  MessageSquare,
  UserPlus,
  FileCheck2,
  BellRing,
} from 'lucide-react';

const STATUS_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#64748b'];

export default function LiveDashboardSection() {
  const { members, expenses, logs, warnings, getStats, getMemberStatus } = useFirebase();
  const {
    revenues,
    vouchers,
    membershipRequests,
    complaints,
    subscriptionPlan,
    setActiveSection,
  } = useAssociation();

  const curYear = Math.max(2025, new Date().getFullYear()).toString();
  const stats = useMemo(() => getStats(curYear), [getStats, curYear]);

  const statusBreakdown = useMemo(() => {
    let paid = 0;
    let partial = 0;
    let unpaid = 0;
    let canceled = 0;
    members.forEach((m) => {
      const st = getMemberStatus(m.amount, m.year, curYear, m.paymentDate, m.isCanceled);
      if (st.isCanceled) canceled++;
      else if (st.isFullyPaid) paid++;
      else if (st.text.includes('جزئي')) partial++;
      else unpaid++;
    });
    return [
      { name: 'مسدد بالكامل', value: paid },
      { name: 'دفع جزئي', value: partial },
      { name: 'غير مسدد', value: unpaid },
      { name: 'ملغي يدوياً', value: canceled },
    ].filter((d) => d.value > 0);
  }, [members, getMemberStatus, curYear]);

  const treasurySummary = useMemo(() => {
    const opening = Number(subscriptionPlan.openingTreasuryBalance) || 0;
    const otherRev = revenues.reduce((s, r) => s + r.amount, 0);
    const vchIn = vouchers.filter((v) => v.type === 'receipt').reduce((s, v) => s + v.amount, 0);
    const vchOut = vouchers.filter((v) => v.type === 'payment').reduce((s, v) => s + v.amount, 0);
    const netFund = opening + stats.totalBalance + otherRev + vchIn - stats.totalExpenses - vchOut;
    return {
      netFund,
      totalIn: stats.totalBalance + otherRev + vchIn,
      totalOut: stats.totalExpenses + vchOut,
    };
  }, [stats, revenues, vouchers, subscriptionPlan.openingTreasuryBalance]);

  const collectionRate =
    stats.totalMembers > 0 ? Math.round((stats.paidMembers / stats.totalMembers) * 100) : 0;

  const pendingRequests = membershipRequests.filter((r) => r.status === 'pending').length;
  const openComplaints = complaints.filter((c) => c.status !== 'resolved').length;

  const familyChart = useMemo(() => {
    const map: Record<string, { name: string; الأعضاء: number; التحصيل: number }> = {};
    members.forEach((m) => {
      const key = m.familyName || m.branchName || 'عام';
      if (!map[key]) map[key] = { name: key, الأعضاء: 0, التحصيل: 0 };
      map[key]['الأعضاء'] += 1;
      map[key]['التحصيل'] += Number(m.amount) || 0;
    });
    return Object.values(map).slice(0, 6);
  }, [members]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Activity className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">لوحة المؤشرات والإحصائيات المباشرة</h1>
            <p className="text-sm text-muted-foreground">نظرة فورية شاملة على أداء الجمعية والمؤشرات المالية والإدارية لعام {curYear}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setActiveSection('ai-assistant')}>
            <Bot className="ml-2 h-4 w-4 text-primary" /> المساعد الذكي
          </Button>
          <Button onClick={() => setActiveSection('paid-report')}>طباعة الكشف الرسمي</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-primary/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">إجمالي الأعضاء</p>
              <p className="text-2xl font-black mt-1">{stats.totalMembers}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">نسبة التحصيل: {collectionRate}%</p>
            </div>
            <Users className="h-9 w-9 text-blue-500 opacity-80" />
          </CardContent>
        </Card>

        <Card className="border-emerald-500/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">رصيد صندوق الجمعية</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">{treasurySummary.netFund.toLocaleString()} د.ل</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">وارد: {treasurySummary.totalIn.toLocaleString()} د.ل</p>
            </div>
            <Wallet className="h-9 w-9 text-emerald-500 opacity-80" />
          </CardContent>
        </Card>

        <Card className="border-amber-500/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">متأخرات وتنبيهات السداد</p>
              <p className="text-2xl font-black text-amber-600 mt-1">{warnings.length}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">غير مسددين {curYear}: {stats.unpaidMembers}</p>
            </div>
            <BellRing className="h-9 w-9 text-amber-500 opacity-80" />
          </CardContent>
        </Card>

        <Card className="border-purple-500/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">طلبات وشكاوى قيد المتابعة</p>
              <p className="text-2xl font-black text-purple-600 mt-1">{pendingRequests + openComplaints}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{pendingRequests} طلب عضوية • {openComplaints} شكوى</p>
            </div>
            <AlertCircle className="h-9 w-9 text-purple-500 opacity-80" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">توزيع حالات الاشتراكات لعام {curYear}</CardTitle></CardHeader>
          <CardContent className="h-72">
            {statusBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90} label>
                    {statusBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات أعضاء لعرضها.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">توزيع الأعضاء والتحصيل حسب العائلات والفروع</CardTitle></CardHeader>
          <CardContent className="h-72">
            {familyChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={familyChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="التحصيل" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات عائلات بعد.</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader><CardTitle className="text-base">اختصارات المهام السريعة</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="justify-start h-12" onClick={() => setActiveSection('payment')}>
              <CheckCircle2 className="ml-2 h-4 w-4 text-emerald-600" /> دفع اشتراك
            </Button>
            <Button variant="outline" className="justify-start h-12" onClick={() => setActiveSection('membership-requests')}>
              <UserPlus className="ml-2 h-4 w-4 text-blue-600" /> طلبات العضوية
            </Button>
            <Button variant="outline" className="justify-start h-12" onClick={() => setActiveSection('vouchers')}>
              <FileCheck2 className="ml-2 h-4 w-4 text-primary" /> إيصال قبض / صرف
            </Button>
            <Button variant="outline" className="justify-start h-12" onClick={() => setActiveSection('messages')}>
              <MessageSquare className="ml-2 h-4 w-4 text-emerald-600" /> رسائل جماعية
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">أحدث الحركات في المنظومة</CardTitle>
            <Button variant="link" size="sm" onClick={() => setActiveSection('audit-log')}>عرض السجل الكامل</Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {logs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 text-sm">
                <div>
                  <span className="font-semibold">{log.type}</span>
                  <span className="text-xs text-muted-foreground mr-2">({log.userName})</span>
                </div>
                <div className="text-xs font-mono text-muted-foreground">{log.amount || log.time}</div>
              </div>
            ))}
            {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">لا توجد حركات مسجلة حديثاً.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
