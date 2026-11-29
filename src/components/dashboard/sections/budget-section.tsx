'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { exportRowsToExcel } from '@/lib/report-utils';
import { Scale, PlusCircle, Trash2, FileSpreadsheet } from 'lucide-react';

export default function BudgetSection() {
  const { expenses, getStats } = useFirebase();
  const { budgets, revenues, addBudgetItem, deleteBudgetItem } = useAssociation();
  const { toast } = useToast();

  const [selectedYear, setSelectedYear] = useState(Math.max(2025, new Date().getFullYear()).toString());
  const [openAdd, setOpenAdd] = useState(false);
  const [category, setCategory] = useState('');
  const [type, setType] = useState<'revenue' | 'expense'>('expense');
  const [plannedAmount, setPlannedAmount] = useState('');
  const [notes, setNotes] = useState('');

  const years = Array.from({ length: 15 }, (_, i) => (2025 + i).toString());

  const yearBudgets = useMemo(
    () => budgets.filter((b) => b.year === selectedYear),
    [budgets, selectedYear]
  );

  const summary = useMemo(() => {
    const plannedRev = yearBudgets.filter((b) => b.type === 'revenue').reduce((s, b) => s + b.plannedAmount, 0);
    const plannedExp = yearBudgets.filter((b) => b.type === 'expense').reduce((s, b) => s + b.plannedAmount, 0);
    const stats = getStats(selectedYear);
    const actualRev =
      stats.totalBalance +
      revenues.filter((r) => r.date.startsWith(selectedYear)).reduce((s, r) => s + r.amount, 0);
    const actualExp = expenses
      .filter((e) => e.date.startsWith(selectedYear))
      .reduce((s, e) => s + e.amount, 0);
    return { plannedRev, plannedExp, actualRev, actualExp };
  }, [yearBudgets, getStats, selectedYear, revenues, expenses]);

  const handleSave = () => {
    const val = parseFloat(plannedAmount);
    if (!category.trim() || isNaN(val) || val <= 0) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل اسم البند والمبلغ التقديري.' });
      return;
    }
    addBudgetItem({
      year: selectedYear,
      category: category.trim(),
      type,
      plannedAmount: val,
      notes: notes.trim(),
    });
    toast({ title: 'تم الحفظ', description: 'تمت إضافة البند إلى الميزانية السنوية.' });
    setCategory('');
    setPlannedAmount('');
    setNotes('');
    setOpenAdd(false);
  };

  const handleExport = () => {
    exportRowsToExcel(
      `الميزانية_السنوية_${selectedYear}.xlsx`,
      `ميزانية ${selectedYear}`,
      `الميزانية التقديرية لعام ${selectedYear}`,
      ['م', 'البند', 'النوع', 'المبلغ التقديري (د.ل)', 'ملاحظات'],
      yearBudgets.map((b, i) => [
        i + 1,
        b.category,
        b.type === 'revenue' ? 'إيراد متوقع' : 'مصروف مرصود',
        b.plannedAmount,
        b.notes || '',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Scale className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الميزانية السنوية</h1>
            <p className="text-sm text-muted-foreground">تخطيط الموازنة التقديرية للإيرادات والمصروفات ومقارنتها بالأداء الفعلي</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" /> Excel
          </Button>
          <Dialog open={openAdd} onOpenChange={setOpenAdd}>
            <DialogTrigger asChild>
              <Button><PlusCircle className="ml-2 h-4 w-4" /> إضافة بند ميزانية</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>إضافة بند للميزانية التقديرية {selectedYear}</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="space-y-1">
                  <Label>النوع</Label>
                  <Select value={type} onValueChange={(v) => setType(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="revenue">بند إيراد متوقع</SelectItem>
                      <SelectItem value="expense">بند مصروف مرصود (وفيات / تشغيل)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>اسم البند</Label><Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="مثال: مخصص تعويضات الوفيات" /></div>
                <div className="space-y-1"><Label>القيمة المقدرة (د.ل)</Label><Input type="number" value={plannedAmount} onChange={(e) => setPlannedAmount(e.target.value)} /></div>
                <div className="space-y-1"><Label>ملاحظات</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
                <Button onClick={handleSave}>حفظ البند</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">الإيرادات المقدرة</p><p className="text-xl font-bold text-blue-600 mt-1">{summary.plannedRev.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">الإيرادات الفعلية</p><p className="text-xl font-bold text-emerald-600 mt-1">{summary.actualRev.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">المصروفات المرصودة</p><p className="text-xl font-bold text-amber-600 mt-1">{summary.plannedExp.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">المصروفات الفعلية {selectedYear}</p><p className="text-xl font-bold text-red-600 mt-1">{summary.actualExp.toLocaleString()} د.ل</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">بنود الميزانية لعام {selectedYear}</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">البند</TableHead>
                <TableHead className="text-right">التصنيف</TableHead>
                <TableHead className="text-right">الميزانية المرصودة</TableHead>
                <TableHead className="text-right">ملاحظات</TableHead>
                <TableHead className="text-center">حذف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {yearBudgets.length > 0 ? (
                yearBudgets.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-bold">{b.category}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${b.type === 'revenue' ? 'bg-blue-100 text-blue-800' : 'bg-orange-100 text-orange-800'}`}>
                        {b.type === 'revenue' ? 'إيراد متوقع' : 'مصروف مرصود'}
                      </span>
                    </TableCell>
                    <TableCell className="font-bold">{b.plannedAmount.toLocaleString()} د.ل</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{b.notes || '---'}</TableCell>
                    <TableCell className="text-center">
                      <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteBudgetItem(b.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={5} className="text-center h-28 text-muted-foreground">لم يتم إدخال بنود ميزانية لعام {selectedYear} بعد.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
