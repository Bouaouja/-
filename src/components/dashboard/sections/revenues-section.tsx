'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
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
import { TrendingUp, PlusCircle, Trash2, FileSpreadsheet } from 'lucide-react';

const REV_LABELS: Record<string, string> = {
  donations: 'تبرعات ومساهمات أهلية',
  grants: 'منح ودعم مؤسسي',
  investments: 'عوائد وأرباح استثمارية',
  other: 'واردات متنوعة أخرى',
};

export default function RevenuesSection() {
  const { members } = useFirebase();
  const { revenues, addRevenue, deleteRevenue } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'donations' | 'grants' | 'investments' | 'other'>('donations');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [sourceName, setSourceName] = useState('');
  const [notes, setNotes] = useState('');

  const totals = useMemo(() => {
    const subsTotal = members.reduce((s, m) => s + (Number(m.amount) || 0), 0);
    const extraTotal = revenues.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    return { subsTotal, extraTotal, combined: subsTotal + extraTotal };
  }, [members, revenues]);

  const handleSave = () => {
    const val = parseFloat(amount);
    if (!title.trim() || isNaN(val) || val <= 0) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى إدخال البيان والمبلغ بشكل صحيح.' });
      return;
    }
    addRevenue({
      title: title.trim(),
      category,
      amount: val,
      date,
      sourceName: sourceName.trim() || 'فاعل خير / جهة داعمة',
      notes: notes.trim(),
    });
    toast({ title: 'تم التسجيل', description: 'تمت إضافة الوارد/الإيراد بنجاح.' });
    setTitle('');
    setAmount('');
    setSourceName('');
    setNotes('');
    setOpenAdd(false);
  };

  const handleExport = () => {
    exportRowsToExcel(
      'الإيرادات_والواردات.xlsx',
      'الإيرادات',
      'سجل الإيرادات والواردات الإضافية',
      ['م', 'التاريخ', 'البيان', 'التصنيف', 'المصدر', 'المبلغ (د.ل)', 'المسجل'],
      revenues.map((r, i) => [
        i + 1,
        r.date,
        r.title,
        REV_LABELS[r.category] || r.category,
        r.sourceName,
        r.amount,
        r.staffName,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <TrendingUp className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الإيرادات والواردات</h1>
            <p className="text-sm text-muted-foreground">متابعة اشتراكات الأعضاء والتبرعات والمنح وكافة واردات الجمعية</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" /> Excel
          </Button>
          <Dialog open={openAdd} onOpenChange={setOpenAdd}>
            <DialogTrigger asChild>
              <Button><PlusCircle className="ml-2 h-4 w-4" /> تسجيل إيراد / وارد جديد</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>تسجيل إيراد أو تبرع جديد</DialogTitle></DialogHeader>
              <div className="grid gap-3 py-2">
                <div className="space-y-1"><Label>بيان الوارد</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: تبرع لصندوق الوفيات" /></div>
                <div className="space-y-1">
                  <Label>التصنيف</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(REV_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>المبلغ (د.ل)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
                  <div className="space-y-1"><Label>التاريخ</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                </div>
                <div className="space-y-1"><Label>الجهة المانحة / المتبرع</Label><Input value={sourceName} onChange={(e) => setSourceName(e.target.value)} /></div>
                <div className="space-y-1"><Label>ملاحظات</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
                <Button onClick={handleSave}>حفظ الإيراد</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">إيرادات الاشتراكات المحصلة</p><p className="text-2xl font-bold text-blue-600 mt-1">{totals.subsTotal.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">التبرعات والواردات الإضافية</p><p className="text-2xl font-bold text-emerald-600 mt-1">{totals.extraTotal.toLocaleString()} د.ل</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">إجمالي الواردات الكلي</p><p className="text-2xl font-bold text-primary mt-1">{totals.combined.toLocaleString()} د.ل</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">البيان</TableHead>
                <TableHead className="text-right">التصنيف</TableHead>
                <TableHead className="text-right">المصدر</TableHead>
                <TableHead className="text-right">القيمة</TableHead>
                <TableHead className="text-right">الموظف</TableHead>
                <TableHead className="text-center">حذف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {revenues.length > 0 ? (
                revenues.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.date}</TableCell>
                    <TableCell className="font-bold">{r.title}</TableCell>
                    <TableCell>{REV_LABELS[r.category] || r.category}</TableCell>
                    <TableCell>{r.sourceName}</TableCell>
                    <TableCell className="font-bold text-emerald-600">{r.amount.toLocaleString()} د.ل</TableCell>
                    <TableCell>{r.staffName}</TableCell>
                    <TableCell className="text-center">
                      <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteRevenue(r.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-28 text-muted-foreground">لا توجد إيرادات إضافية مسجلة بعد.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
