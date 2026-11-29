'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { getOfficialAssets, printOfficialDocument } from '@/lib/report-utils';
import { Vault, TrendingUp, TrendingDown, Wallet, Printer, Save } from 'lucide-react';

export default function TreasurySection() {
  const { members, expenses } = useFirebase();
  const { revenues, vouchers, subscriptionPlan, updateSubscriptionPlan, setActiveSection } = useAssociation();
  const { toast } = useToast();

  const [openingInput, setOpeningInput] = useState(
    String(subscriptionPlan.openingTreasuryBalance || 0)
  );

  const summary = useMemo(() => {
    const opening = Number(subscriptionPlan.openingTreasuryBalance) || 0;
    const subscriptionsIn = members.reduce((s, m) => s + (Number(m.amount) || 0), 0);
    const otherRevenuesIn = revenues.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const receiptVouchersIn = vouchers
      .filter((v) => v.type === 'receipt')
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);

    const expensesOut = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const paymentVouchersOut = vouchers
      .filter((v) => v.type === 'payment')
      .reduce((s, v) => s + (Number(v.amount) || 0), 0);

    const totalIn = opening + subscriptionsIn + otherRevenuesIn + receiptVouchersIn;
    const totalOut = expensesOut + paymentVouchersOut;
    const currentFund = totalIn - totalOut;

    return {
      opening,
      subscriptionsIn,
      otherRevenuesIn,
      receiptVouchersIn,
      expensesOut,
      paymentVouchersOut,
      totalIn,
      totalOut,
      currentFund,
    };
  }, [members, expenses, revenues, vouchers, subscriptionPlan.openingTreasuryBalance]);

  const handleSaveOpening = () => {
    const val = parseFloat(openingInput);
    if (isNaN(val) || val < 0) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل رصيداً افتتاحياً صحيحاً.' });
      return;
    }
    updateSubscriptionPlan({ openingTreasuryBalance: val });
    toast({ title: 'تم التحديث', description: 'تم تحديث الرصيد الافتتاحي لصندوق الجمعية.' });
  };

  const handlePrintTreasury = async () => {
    const assets = await getOfficialAssets();
    const todayStr = new Date().toLocaleDateString('ar-EG');
    const html = `
      <div class="doc-outer"><div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">المركز المالي لصندوق الجمعية</p></div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" /></div>
          <div class="doc-meta"><div>التاريخ: <strong>${todayStr}</strong></div><div>العملة: <strong>دينار ليبي (د.ل)</strong></div></div>
        </div>
        <div class="doc-title">بيان موقف صندوق جمعية آل بوعوجة</div>
        <table class="doc-table">
          <thead><tr><th>البند المالي</th><th>التصنيف</th><th>القيمة (د.ل)</th></tr></thead>
          <tbody>
            <tr><td>الرصيد الافتتاحي للصندوق</td><td>رصيد أساس</td><td>${summary.opening.toLocaleString()}</td></tr>
            <tr><td>إجمالي اشتراكات الأعضاء المحصلة</td><td>إيرادات تشغيلية</td><td>${summary.subscriptionsIn.toLocaleString()}</td></tr>
            <tr><td>الإيرادات والواردات الإضافية والتبرعات</td><td>واردات أخرى</td><td>${summary.otherRevenuesIn.toLocaleString()}</td></tr>
            <tr><td>إيصالات وسندات القبض</td><td>سندات قبض</td><td>${summary.receiptVouchersIn.toLocaleString()}</td></tr>
            <tr><td>إجمالي المصروفات المسجلة</td><td>مصروفات</td><td>(${summary.expensesOut.toLocaleString()})</td></tr>
            <tr><td>إيصالات وسندات الصرف</td><td>سندات صرف</td><td>(${summary.paymentVouchersOut.toLocaleString()})</td></tr>
            <tr style="background:#f3f4f6;font-weight:800;"><td colspan="2">الرصيد الصافي المتاح حالياً في صندوق الجمعية</td><td>${summary.currentFund.toLocaleString()} د.ل</td></tr>
          </tbody>
        </table>
        <div class="doc-signatures">
          <div class="doc-sig-box"><span>أمين الصندوق</span><div class="doc-stamp"><img src="${assets.treasurerStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
          <div class="doc-sig-box"><span>اعتماد إدارة الجمعية</span><div class="doc-stamp"><img src="${assets.adminStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
        </div>
        <div class="doc-footer"><span>جمعية آل بوعوجة</span><span>تقرير الصندوق المالي</span></div>
      </div></div>
    `;
    await printOfficialDocument('تقرير صندوق الجمعية', html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Vault className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">صندوق الجمعية</h1>
            <p className="text-sm text-muted-foreground">الرصيد الفعلي المتاح في الصندوق وملخص كافة المقبوضات والمدفوعات</p>
          </div>
        </div>
        <Button onClick={handlePrintTreasury}>
          <Printer className="ml-2 h-4 w-4" /> طباعة بيان الصندوق
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm opacity-90">الرصيد الصافي الحالي بالصندوق</p>
              <p className="text-3xl font-black mt-2">{summary.currentFund.toLocaleString()} د.ل</p>
            </div>
            <Wallet className="h-11 w-11 opacity-80" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">إجمالي التدفقات الداخلة</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{summary.totalIn.toLocaleString()} د.ل</p>
            </div>
            <TrendingUp className="h-9 w-9 text-blue-500" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">إجمالي التدفقات الخارجة</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{summary.totalOut.toLocaleString()} د.ل</p>
            </div>
            <TrendingDown className="h-9 w-9 text-red-500" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>تفاصيل حركة الصندوق</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-lg bg-muted/40"><span>الرصيد الافتتاحي</span><strong className="font-mono">{summary.opening.toLocaleString()} د.ل</strong></div>
            <div className="flex justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20"><span>(+) اشتراكات الأعضاء المحصلة</span><strong className="text-emerald-600">{summary.subscriptionsIn.toLocaleString()} د.ل</strong></div>
            <div className="flex justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20"><span>(+) إيرادات وتبرعات إضافية</span><strong className="text-emerald-600">{summary.otherRevenuesIn.toLocaleString()} د.ل</strong></div>
            <div className="flex justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20"><span>(+) سندات القبض</span><strong className="text-emerald-600">{summary.receiptVouchersIn.toLocaleString()} د.ل</strong></div>
            <div className="flex justify-between p-3 rounded-lg bg-red-500/5 border border-red-500/20"><span>(-) المصروفات المسجلة</span><strong className="text-red-600">{summary.expensesOut.toLocaleString()} د.ل</strong></div>
            <div className="flex justify-between p-3 rounded-lg bg-red-500/5 border border-red-500/20"><span>(-) سندات الصرف</span><strong className="text-red-600">{summary.paymentVouchersOut.toLocaleString()} د.ل</strong></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>ضبط الرصيد الافتتاحي والاختصارات</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label>الرصيد الافتتاحي للصندوق (د.ل)</Label>
              <div className="flex gap-2">
                <Input type="number" value={openingInput} onChange={(e) => setOpeningInput(e.target.value)} />
                <Button onClick={handleSaveOpening}><Save className="ml-1 h-4 w-4" /> حفظ</Button>
              </div>
              <p className="text-xs text-muted-foreground">يمثل المبلغ المرحّل في خزينة الجمعية قبل بدء التقييد الإلكتروني.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button variant="outline" onClick={() => setActiveSection('revenues')}>إدارة الإيرادات والواردات</Button>
              <Button variant="outline" onClick={() => setActiveSection('vouchers')}>إصدار إيصال قبض / صرف</Button>
              <Button variant="outline" onClick={() => setActiveSection('expenses')}>تسجيل مصروف جديد</Button>
              <Button variant="outline" onClick={() => setActiveSection('financial-ledger')}>سجل العمليات المالية</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
