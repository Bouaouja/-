'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { exportRowsToExcel } from '@/lib/report-utils';
import { AlertTriangle, PlusCircle, Trash2, CheckCircle2, FileSpreadsheet, DollarSign } from 'lucide-react';

export default function DebtsSection() {
  const { members, getSubscriptionFee } = useFirebase();
  const { debts, addDebt, recordDebtPayment, deleteDebt, openMemberStatement } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [notes, setNotes] = useState('');

  const [payDialogId, setPayDialogId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const subscriptionArrears = useMemo(() => {
    const curYear = Math.max(2025, new Date().getFullYear());
    return members
      .filter((m) => !m.isCanceled && (parseInt(m.year, 10) || 2025) <= curYear)
      .map((m) => {
        const startY = parseInt(m.year, 10) || 2025;
        let required = 0;
        for (let y = startY; y <= curYear; y++) required += getSubscriptionFee(y.toString());
        const remaining = Math.max(0, required - (Number(m.amount) || 0));
        return { ...m, required, remaining };
      })
      .filter((m) => m.remaining > 0)
      .sort((a, b) => b.remaining - a.remaining);
  }, [members, getSubscriptionFee]);

  const totalArrears = useMemo(
    () => subscriptionArrears.reduce((s, m) => s + m.remaining, 0),
    [subscriptionArrears]
  );

  const totalManualRemaining = useMemo(
    () => debts.reduce((s, d) => s + Math.max(0, d.amount - d.paidAmount), 0),
    [debts]
  );

  const handleAddDebt = () => {
    const m = members.find((x) => x.id === memberId);
    const val = parseFloat(amount);
    if (!m || !title.trim() || isNaN(val) || val <= 0) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'اختر العضو وأدخل البيان والمبلغ بشكل صحيح.' });
      return;
    }
    addDebt({
      memberId: m.id,
      memberName: m.name,
      title: title.trim(),
      amount: val,
      paidAmount: 0,
      dueDate,
      notes: notes.trim(),
    });
    toast({ title: 'تم التسجيل', description: `تم تسجيل مستحق مالي على ${m.name}.` });
    setTitle('');
    setAmount('');
    setNotes('');
    setOpenAdd(false);
  };

  const handlePayDebt = () => {
    if (!payDialogId) return;
    const val = parseFloat(payAmount);
    if (isNaN(val) || val <= 0) return;
    recordDebtPayment(payDialogId, val);
    toast({ title: 'تم السداد', description: 'تم خصم الدفعة المسددة من الدين بنجاح.' });
    setPayDialogId(null);
    setPayAmount('');
  };

  const handleExport = () => {
    exportRowsToExcel(
      'الديون_والمستحقات.xlsx',
      'المستحقات',
      'كشف متأخرات الاشتراكات والمستحقات المالية',
      ['م', 'العضو', 'سنة الانضمام', 'المطلوب التراكمي', 'المدفوع', 'المتبقي المستحق'],
      subscriptionArrears.map((m, idx) => [idx + 1, m.name, m.year, m.required, m.amount, m.remaining])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">سجل الديون والمستحقات</h1>
            <p className="text-sm text-muted-foreground">متابعة المتأخرات التلقائية للاشتراكات وتسجيل المستحقات الخاصة والأقساط</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" /> تصدير Excel
          </Button>
          <Dialog open={openAdd} onOpenChange={setOpenAdd}>
            <DialogTrigger asChild>
              <Button><PlusCircle className="ml-2 h-4 w-4" /> تسجيل مستحق / دين جديد</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>تسجيل التزام أو مستحق على عضو</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="space-y-1">
                  <Label>العضو</Label>
                  <Select value={memberId} onValueChange={setMemberId}>
                    <SelectTrigger><SelectValue placeholder="اختر العضو..." /></SelectTrigger>
                    <SelectContent>
                      {members.map((m) => (
                        <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>البيان</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: مساهمة طارئة / متأخرات سابقة" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>القيمة (د.ل)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
                  <div className="space-y-1"><Label>تاريخ الاستحقاق</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
                </div>
                <div className="space-y-1"><Label>ملاحظات</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
                <Button onClick={handleAddDebt}>حفظ المستحق</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">متأخرات الاشتراكات المستحقة</p><p className="text-2xl font-bold text-red-600 mt-1">{totalArrears.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">الديون والالتزامات الخاصة المتبقية</p><p className="text-2xl font-bold text-amber-600 mt-1">{totalManualRemaining.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">إجمالي الذمم المدينة للجمعية</p><p className="text-2xl font-bold text-primary mt-1">{(totalArrears + totalManualRemaining).toLocaleString()} د.ل</p></CardContent></Card>
      </div>

      <Tabs defaultValue="arrears">
        <TabsList>
          <TabsTrigger value="arrears">متأخرات الاشتراكات ({subscriptionArrears.length})</TabsTrigger>
          <TabsTrigger value="manual">سجل الديون الخاصة ({debts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="arrears">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="text-right">م</TableHead>
                    <TableHead className="text-right">اسم العضو</TableHead>
                    <TableHead className="text-right">سنة الانضمام</TableHead>
                    <TableHead className="text-right">المطلوب الكلي</TableHead>
                    <TableHead className="text-right">المدفوع</TableHead>
                    <TableHead className="text-right">المتبقي</TableHead>
                    <TableHead className="text-center">كشف الحساب</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscriptionArrears.length > 0 ? (
                    subscriptionArrears.map((m, idx) => (
                      <TableRow key={m.id}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell className="font-bold">{m.name}</TableCell>
                        <TableCell>{m.year}</TableCell>
                        <TableCell>{m.required.toLocaleString()} د.ل</TableCell>
                        <TableCell className="text-emerald-600">{m.amount.toLocaleString()} د.ل</TableCell>
                        <TableCell className="font-bold text-red-600">{m.remaining.toLocaleString()} د.ل</TableCell>
                        <TableCell className="text-center">
                          <Button size="sm" variant="outline" onClick={() => openMemberStatement(m.id)}>كشف الحساب</Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow><TableCell colSpan={7} className="text-center h-28 text-muted-foreground">جميع الأعضاء النشطين مسددون دون متأخرات!</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manual">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="text-right">العضو</TableHead>
                    <TableHead className="text-right">البيان</TableHead>
                    <TableHead className="text-right">المبلغ الكلي</TableHead>
                    <TableHead className="text-right">المسدد</TableHead>
                    <TableHead className="text-right">المتبقي</TableHead>
                    <TableHead className="text-right">الاستحقاق</TableHead>
                    <TableHead className="text-center">إجراء</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {debts.length > 0 ? (
                    debts.map((d) => {
                      const rem = Math.max(0, d.amount - d.paidAmount);
                      return (
                        <TableRow key={d.id}>
                          <TableCell className="font-bold">{d.memberName}</TableCell>
                          <TableCell>{d.title}</TableCell>
                          <TableCell>{d.amount.toLocaleString()} د.ل</TableCell>
                          <TableCell className="text-emerald-600">{d.paidAmount.toLocaleString()} د.ل</TableCell>
                          <TableCell className={rem > 0 ? 'font-bold text-red-600' : 'text-emerald-600 font-bold'}>
                            {rem > 0 ? `${rem.toLocaleString()} د.ل` : 'مسدد ✅'}
                          </TableCell>
                          <TableCell>{d.dueDate}</TableCell>
                          <TableCell className="text-center">
                            <div className="flex justify-center gap-2">
                              {rem > 0 ? (
                                <Button size="sm" variant="outline" onClick={() => { setPayDialogId(d.id); setPayAmount(String(rem)); }}>
                                  <DollarSign className="ml-1 h-4 w-4" /> سداد دفعة
                                </Button>
                              ) : (
                                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                              )}
                              <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteDebt(d.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow><TableCell colSpan={7} className="text-center h-28 text-muted-foreground">لا توجد ديون خاصة مسجلة.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(payDialogId)} onOpenChange={(o) => !o && setPayDialogId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>تسجيل دفعة سداد مستحق</DialogTitle></DialogHeader>
          <div className="space-y-2 py-2">
            <Label>المبلغ المسدد الآن (د.ل)</Label>
            <Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialogId(null)}>إلغاء</Button>
            <Button onClick={handlePayDebt}>تأكيد السداد</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
