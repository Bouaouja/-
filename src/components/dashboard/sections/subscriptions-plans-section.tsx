'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { CalendarClock, Save, CircleDollarSign } from 'lucide-react';

export default function SubscriptionsPlansSection() {
  const { members, getSubscriptionFee, setSubscriptionFeeForYear, getMemberStatus } = useFirebase();
  const { subscriptionPlan, updateSubscriptionPlan, setActiveSection } = useAssociation();
  const { toast } = useToast();

  const [selectedYear, setSelectedYear] = useState(Math.max(2025, new Date().getFullYear()).toString());
  const [annualFeeInput, setAnnualFeeInput] = useState(String(getSubscriptionFee(selectedYear)));
  const [monthlyFeeInput, setMonthlyFeeInput] = useState(String(subscriptionPlan.defaultMonthlyFee || 10));
  const [dueDayInput, setDueDayInput] = useState(String(subscriptionPlan.dueDayOfMonth || 1));
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(subscriptionPlan.billingCycle);

  const years = Array.from({ length: 15 }, (_, i) => (2025 + i).toString());

  const handleYearChange = (y: string) => {
    setSelectedYear(y);
    setAnnualFeeInput(String(getSubscriptionFee(y)));
  };

  const handleSavePlans = () => {
    const ann = parseFloat(annualFeeInput);
    const mon = parseFloat(monthlyFeeInput);
    const day = parseInt(dueDayInput, 10);
    if (!isNaN(ann) && ann > 0) {
      setSubscriptionFeeForYear(selectedYear, ann);
    }
    if (!isNaN(mon) && mon > 0) {
      updateSubscriptionPlan({
        defaultMonthlyFee: mon,
        billingCycle,
        dueDayOfMonth: !isNaN(day) && day >= 1 && day <= 28 ? day : 1,
      });
    }
    toast({ title: 'تم الحفظ', description: `تم تحديث خطة الاشتراك الشهري والسنوي لعام ${selectedYear}.` });
  };

  const memberProgress = useMemo(() => {
    const annFee = getSubscriptionFee(selectedYear);
    const monFee = subscriptionPlan.defaultMonthlyFee || Math.round((annFee / 12) * 10) / 10;
    return members.slice(0, 50).map((m) => {
      const st = getMemberStatus(m.amount, m.year, selectedYear, m.paymentDate, m.isCanceled);
      const monthsCovered = monFee > 0 ? Math.min(12, Math.floor((st.amountInYear / annFee) * 12)) : 0;
      return { ...m, st, monthsCovered, annFee, monFee };
    });
  }, [members, selectedYear, getSubscriptionFee, subscriptionPlan.defaultMonthlyFee, getMemberStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarClock className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الاشتراكات الشهرية والسنوية</h1>
            <p className="text-sm text-muted-foreground">ضبط رسوم الاشتراك السنوية والشهرية ومتابعة الأشهر المسددة لكل عضو</p>
          </div>
        </div>
        <Button onClick={() => setActiveSection('payment')}>
          <CircleDollarSign className="ml-2 h-4 w-4" /> تسجيل دفعة اشتراك
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">إعدادات رسوم الاشتراك</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div className="space-y-1.5">
            <Label>السنة</Label>
            <Select value={selectedYear} onValueChange={handleYearChange}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>الاشتراك السنوي (د.ل)</Label>
            <Input type="number" value={annualFeeInput} onChange={(e) => setAnnualFeeInput(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>الاشتراك الشهري (د.ل)</Label>
            <Input type="number" value={monthlyFeeInput} onChange={(e) => setMonthlyFeeInput(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>دورة السداد المعتمدة</Label>
            <Select value={billingCycle} onValueChange={(v) => setBillingCycle(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="annual">سنوية</SelectItem>
                <SelectItem value="monthly">شهرية</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSavePlans}>
            <Save className="ml-2 h-4 w-4" /> حفظ الإعدادات
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">تغطية الاشتراكات لعام {selectedYear} (الأشهر المغطاة من 12 شهر)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">العضو</TableHead>
                <TableHead className="text-right">المدفوع في {selectedYear}</TableHead>
                <TableHead className="text-right">المطلوب السنوي</TableHead>
                <TableHead className="text-right">الأشهر المغطاة</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {memberProgress.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-bold">{row.name}</TableCell>
                  <TableCell>{row.st.amountInYear.toLocaleString()} د.ل</TableCell>
                  <TableCell>{row.annFee.toLocaleString()} د.ل</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-28 h-2.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${(row.monthsCovered / 12) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold">{row.monthsCovered} / 12 شهر</span>
                    </div>
                  </TableCell>
                  <TableCell><span className={`font-semibold text-sm ${row.st.color}`}>{row.st.text}</span></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
