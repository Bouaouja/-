
'use client';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { Landmark, PlusCircle, Trash2, Edit, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { BankAccount } from '@/lib/types';

export default function BankAccountsSection() {
  const { bankAccounts, addBankAccount, updateBankAccount, deleteBankAccount, activeUser } = useFirebase();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newAccountNumber, setNewAccountNumber] = useState('');
  const [newAccountHolder, setNewAccountHolder] = useState('');
  const [newIban, setNewIban] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBankName, setEditBankName] = useState('');
  const [editAccountNumber, setEditAccountNumber] = useState('');
  const [editAccountHolder, setEditAccountHolder] = useState('');
  const [editIban, setEditIban] = useState('');

  const handleAdd = () => {
    if (newBankName && newAccountNumber) {
      addBankAccount({
        bankName: newBankName,
        accountNumber: newAccountNumber,
        accountHolder: newAccountHolder,
        iban: newIban,
      });
      toast({ title: 'نجاح', description: 'تم إضافة الحساب المصرفي بنجاح.' });
      setNewBankName('');
      setNewAccountNumber('');
      setNewAccountHolder('');
      setNewIban('');
      setIsAddOpen(false);
    } else {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى إدخل اسم المصرف ورقم الحساب.' });
    }
  };

  const handleStartEdit = (account: BankAccount) => {
    setEditingId(account.id);
    setEditBankName(account.bankName);
    setEditAccountNumber(account.accountNumber);
    setEditAccountHolder(account.accountHolder || '');
    setEditIban(account.iban || '');
  };

  const handleSaveEdit = () => {
    if (editingId && editBankName && editAccountNumber) {
      updateBankAccount({
        id: editingId,
        bankName: editBankName,
        accountNumber: editAccountNumber,
        accountHolder: editAccountHolder,
        iban: editIban,
      });
      toast({ title: 'نجاح', description: 'تم تحديث بيانات الحساب.' });
      setEditingId(null);
    }
  };

  const handleDelete = (id: string) => {
    deleteBankAccount(id);
    toast({ title: 'نجاح', description: 'تم حذف الحساب المصرفي.' });
  };

  if (activeUser?.role !== 'admin') {
    return <div className="p-8 text-center text-destructive font-bold">عذراً، لا تملك صلاحية الوصول لهذه الصفحة.</div>;
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Landmark className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          <h1 className="text-2xl md:text-3xl font-bold">إدارة الحسابات المصرفية</h1>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 h-11 px-6 text-base shadow-md">
              <PlusCircle className="h-5 w-5" />
              إضافة حساب جديد
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>إضافة حساب مصرفي جديد</DialogTitle>
            </DialogHeader>
            <div className="grid gap-5 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="bank" className="text-right">المصرف:</Label>
                <Input id="bank" value={newBankName} onChange={(e) => setNewBankName(e.target.value)} className="col-span-3 h-11" placeholder="مثال: مصرف الوحدة" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="accNum" className="text-right">رقم الحساب:</Label>
                <Input id="accNum" value={newAccountNumber} onChange={(e) => setNewAccountNumber(e.target.value)} className="col-span-3 h-11 font-mono" />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="iban" className="text-right">رقم IBAN:</Label>
                <Input id="iban" value={newIban} onChange={(e) => setNewIban(e.target.value)} className="col-span-3 h-11 font-mono" placeholder="LY..." />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="holder" className="text-right">صاحب الحساب:</Label>
                <Input id="holder" value={newAccountHolder} onChange={(e) => setNewAccountHolder(e.target.value)} className="col-span-3 h-11" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>إلغاء</Button>
              <Button onClick={handleAdd}>حفظ البيانات</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead className="text-right py-4 font-bold text-slate-800">المصرف / صاحب الحساب</TableHead>
                  <TableHead className="text-right font-bold text-slate-800">رقم الحساب / IBAN</TableHead>
                  <TableHead className="text-center font-bold text-slate-800">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bankAccounts && bankAccounts.length > 0 ? bankAccounts.map((account) => (
                  <TableRow key={account.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="min-w-[200px]">
                      <div className="flex flex-col gap-2">
                        {editingId === account.id ? (
                          <>
                            <Input 
                              value={editBankName} 
                              onChange={(e) => setEditBankName(e.target.value)} 
                              className="h-10 text-base font-bold border-primary/30" 
                              placeholder="اسم المصرف"
                            />
                            <Input 
                              value={editAccountHolder} 
                              onChange={(e) => setEditAccountHolder(e.target.value)} 
                              className="h-10 text-base border-primary/30" 
                              placeholder="اسم صاحب الحساب" 
                            />
                          </>
                        ) : (
                          <>
                            <span className="font-bold text-primary text-lg whitespace-nowrap">{account.bankName}</span>
                            <span className="text-base text-muted-foreground font-semibold whitespace-nowrap">{account.accountHolder || '---'}</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="min-w-[250px]">
                      <div className="flex flex-col gap-2">
                        {editingId === account.id ? (
                          <>
                            <div className="flex items-center gap-2">
                               <Label className="text-[10px] w-8">ACC:</Label>
                               <Input 
                                 value={editAccountNumber} 
                                 onChange={(e) => setEditAccountNumber(e.target.value)} 
                                 className="h-11 font-mono text-base border-primary/30" 
                                 placeholder="رقم الحساب" 
                               />
                            </div>
                            <div className="flex items-center gap-2">
                               <Label className="text-[10px] w-8">IBAN:</Label>
                               <Input 
                                 value={editIban} 
                                 onChange={(e) => setEditIban(e.target.value)} 
                                 className="h-11 font-mono text-base border-primary/30" 
                                 placeholder="IBAN" 
                               />
                            </div>
                          </>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                               <span className="text-[10px] text-muted-foreground bg-slate-100 px-1.5 py-0.5 rounded font-bold uppercase">Acc</span>
                               <span className="font-mono text-lg font-bold tracking-wider whitespace-nowrap">{account.accountNumber}</span>
                            </div>
                            {account.iban && (
                              <div className="flex items-center gap-2">
                                 <span className="text-[10px] text-muted-foreground bg-slate-100 px-1.5 py-0.5 rounded font-bold uppercase">IBAN</span>
                                 <span className="font-mono text-lg font-bold tracking-tight text-slate-700 whitespace-nowrap">{account.iban}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-3">
                        {editingId === account.id ? (
                          <>
                            <Button variant="default" size="sm" className="bg-emerald-600 hover:bg-emerald-700 h-10 px-4 gap-2" onClick={handleSaveEdit}>
                              <Save className="h-4 w-4" />
                              حفظ
                            </Button>
                            <Button variant="ghost" size="sm" className="text-slate-500 h-10 w-10" onClick={() => setEditingId(null)}>
                              <X className="h-5 w-5" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/10 h-10 w-10 rounded-full" onClick={() => handleStartEdit(account)}>
                              <Edit className="h-5 w-5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-10 w-10 rounded-full" onClick={() => handleDelete(account.id)}>
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center h-32 text-muted-foreground italic">لا توجد حسابات مصرفية مسجلة حالياً.</TableCell>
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
