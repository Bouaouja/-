'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { exportRowsToExcel, getOfficialAssets, printOfficialDocument } from '@/lib/report-utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts';
import { PieChart as PieIcon, FileSpreadsheet, Printer } from 'lucide-react';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444'];

export default function ProfitReportSection() {
  const { members, expenses } = useFirebase();
  const { revenues } = useAssociation();

  const metrics = useMemo(() => {
    const subs = members.reduce((s, m) => s + (Number(m.amount) || 0), 0);
    const otherRev = revenues.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const totalInflow = subs + otherRev;

    const expTotal = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalOutflow = expTotal;
    const netSurplus = totalInflow - totalOutflow;

    const breakdownPie = [
      { name: 'الاشتراكات', value: subs },
      { name: 'تبرعات وواردات', value: otherRev },
      { name: 'إجمالي المصروفات', value: totalOutflow },
    ].filter((x) => x.value > 0);

    const monthlyMap: Record<string, { month: string; إيرادات: number; مصروفات: number }> = {};
    const addM = (dateStr: string | undefined, type: 'in' | 'out', val: number) => {
      const m = dateStr && dateStr.length >= 7 ? dateStr.slice(0, 7) : new Date().toISOString().slice(0, 7);
      if (!monthlyMap[m]) monthlyMap[m] = { month: m, إيرادات: 0, مصروفات: 0 };
      if (type === 'in') monthlyMap[m]['إيرادات'] += val;
      else monthlyMap[m]['مصروفات'] += val;
    };

    revenues.forEach((r) => addM(r.date, 'in', r.amount));
    expenses.forEach((e) => addM(e.date, 'out', e.amount));
    if (subs > 0) addM(new Date().toISOString().slice(0, 10), 'in', subs);

    const monthlySeries = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));

    return { subs, otherRev, totalInflow, expTotal, totalOutflow, netSurplus, breakdownPie, monthlySeries };
  }, [members, expenses, revenues]);

  const handleExport = () => {
    exportRowsToExcel(
      'تقرير_الأرباح_والمصروفات.xlsx',
      'الفائض والمصروفات',
      'تقرير الفائض والإيرادات والمصروفات',
      ['البند', 'القيمة (د.ل)'],
      [
        ['اشتراكات الأعضاء المحصلة', metrics.subs],
        ['تبرعات وإيرادات إضافية', metrics.otherRev],
        ['إجمالي الإيرادات', metrics.totalInflow],
        ['المصروفات التشغيلية والتكافلية', metrics.expTotal],
        ['إجمالي المصروفات', metrics.totalOutflow],
        ['صافي الفائض المالي', metrics.netSurplus],
      ]
    );
  };

  const handlePrint = async () => {
    const assets = await getOfficialAssets();
    const html = `
      <div class="doc-outer"><div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">التقرير التحليلي للفائض والمصروفات</p></div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" /></div>
          <div class="doc-meta"><div>التاريخ: <strong>${new Date().toLocaleDateString('ar-EG')}</strong></div></div>
        </div>
        <div class="doc-title">تقرير الأرباح (الفائض) والمصروفات</div>
        <table class="doc-table">
          <thead><tr><th>البند المالي</th><th>القيمة (د.ل)</th></tr></thead>
          <tbody>
            <tr><td>إجمالي اشتراكات الأعضاء</td><td>${metrics.subs.toLocaleString()}</td></tr>
            <tr><td>الإيرادات والتبرعات الإضافية</td><td>${metrics.otherRev.toLocaleString()}</td></tr>
            <tr style="font-weight:700;background:#f0fdf4;"><td>إجمالي الإيرادات الكلي</td><td>${metrics.totalInflow.toLocaleString()} د.ل</td></tr>
            <tr><td>المصروفات المسجلة</td><td>${metrics.expTotal.toLocaleString()}</td></tr>
            <tr style="font-weight:700;background:#fef2f2;"><td>إجمالي المصروفات الكلي</td><td>${metrics.totalOutflow.toLocaleString()} د.ل</td></tr>
            <tr style="font-weight:800;background:#eff6ff;"><td>صافي الفائض (الربح التشغيلي للجمعية)</td><td>${metrics.netSurplus.toLocaleString()} د.ل</td></tr>
          </tbody>
        </table>
        <div class="doc-signatures">
          <div class="doc-stamp-card"><div class="doc-stamp-inner"><div class="doc-stamp-head"><span>أمين الصندوق</span><span class="doc-stamp-org">جمعية آل بوعوجة</span></div><div class="doc-stamp-body"><div class="doc-stamp"><img src="${assets.treasurerStampSrc}" alt="ختم أمين الصندوق" /></div><div class="doc-sig-slot"><img src="${assets.treasurerSignatureSrc}" alt="توقيع أمين الصندوق" class="doc-signature-img" /><span class="doc-sig-caption">توقيع أمين الصندوق</span></div></div><div class="doc-stamp-foot">الختم والتوقيع الرسمي</div></div></div>
          <div class="doc-stamp-card is-admin"><div class="doc-stamp-inner"><div class="doc-stamp-head"><span>اعتماد إدارة الجمعية</span><span class="doc-stamp-org">جمعية آل بوعوجة</span></div><div class="doc-stamp-body"><div class="doc-stamp is-admin"><img src="${assets.adminStampSrc}" alt="ختم إدارة الجمعية" /></div><div class="doc-sig-slot"><span class="doc-sig-caption" style="margin-top:28px;">يعتمد / الختم الرسمي</span></div></div><div class="doc-stamp-foot">الختم والاعتماد الإداري</div></div></div>
        </div>
      </div></div>
    `;
    await printOfficialDocument('تقرير الفائض والمصروفات', html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <PieIcon className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">تقرير الأرباح والمصروفات</h1>
            <p className="text-sm text-muted-foreground">تحليل الإيرادات مقابل المصروفات وصافي الفائض المالي للجمعية</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" /> Excel
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="ml-2 h-4 w-4" /> طباعة التقرير
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">إجمالي الإيرادات</p><p className="text-2xl font-bold text-emerald-600 mt-1">{metrics.totalInflow.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">إجمالي المصروفات</p><p className="text-2xl font-bold text-red-600 mt-1">{metrics.totalOutflow.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">صافي الفائض</p><p className={`text-2xl font-bold mt-1 ${metrics.netSurplus >= 0 ? 'text-primary' : 'text-red-600'}`}>{metrics.netSurplus.toLocaleString()} د.ل</p></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">مقارنة الإيرادات والمصروفات الشهرية</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="إيرادات" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="مصروفات" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">توزيع التدفقات المالية</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.breakdownPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {metrics.breakdownPie.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
