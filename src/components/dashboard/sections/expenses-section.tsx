'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { Receipt, PlusCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function ExpensesSection() {
  const { expenses, addExpense, deleteExpense, activeUser } = useFirebase();
  const { toast } = useToast();
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState(new Date().toLocaleDateString('en-CA'));

  const handleAddExpense = () => {
    const amount = parseFloat(newAmount);
    if (newTitle && !isNaN(amount) && amount > 0) {
      addExpense({
        title: newTitle,
        amount: amount,
        date: newDate,
      });
      toast({ title: 'نجاح', description: 'تم إضافة المصروف بنجاح.' });
      setNewTitle('');
      setNewAmount('');
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى إدخال بيانات صحيحة.' });
    }
  };

  const handleDelete = (id: string) => {
    deleteExpense(id);
    toast({ title: 'نجاح', description: 'تم حذف المصروف.' });
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Receipt className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          <h1 className="text-2xl md:text-3xl font-bold">إدارة المصروفات</h1>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button><PlusCircle className="ml-2 h-5 w-5"/>إضافة مصروف جديد</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>تسجيل مصروف جديد</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="title" className="text-right">بيان المصروف:</Label>
                    <Input id="title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="col-span-3" placeholder="مثال: فاتورة كهرباء" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="amount" className="text-right">القيمة (د.ل):</Label>
                    <Input id="amount" value={newAmount} onChange={(e) => setNewAmount(e.target.value)} type="number" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="date" className="text-right">التاريخ:</Label>
                    <Input id="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} type="date" className="col-span-3" />
                </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="secondary">إلغاء</Button></DialogClose>
              <DialogClose asChild><Button onClick={handleAddExpense}>حفظ</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-lg">
        <CardContent className="p-0">
          <div className="overflow-x-auto rounded-lg">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">البيان</TableHead>
                  <TableHead className="text-right">المبلغ</TableHead>
                  <TableHead className="text-right">الموظف</TableHead>
                  {activeUser?.role === 'admin' && <TableHead className="text-center">إجراء</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses && expenses.length > 0 ? expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{expense.date}</TableCell>
                    <TableCell className="font-semibold">{expense.title}</TableCell>
                    <TableCell>{expense.amount.toLocaleString()} د.ل</TableCell>
                    <TableCell>{expense.staffName}</TableCell>
                    {activeUser?.role === 'admin' && (
                        <TableCell className="text-center">
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(expense.id)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </TableCell>
                    )}
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={activeUser?.role === 'admin' ? 5 : 4} className="text-center h-24">لا توجد مصروفات مسجلة.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}