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
import { GitBranch, PlusCircle, Trash2, Users, FileSpreadsheet } from 'lucide-react';

export default function FamiliesBranchesSection() {
  const { members, updateMember } = useFirebase();
  const { familiesBranches, addFamilyBranch, deleteFamilyBranch } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [type, setType] = useState<'family' | 'branch'>('family');
  const [name, setName] = useState('');
  const [headName, setHeadName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [assignMemberId, setAssignMemberId] = useState('');
  const [assignFamily, setAssignFamily] = useState('');

  const statsMap = useMemo(() => {
    const map: Record<string, { count: number; totalAmount: number }> = {};
    familiesBranches.forEach((fb) => {
      map[fb.name] = { count: 0, totalAmount: 0 };
    });
    members.forEach((m) => {
      const key = m.familyName || m.branchName;
      if (key && map[key]) {
        map[key].count += 1;
        map[key].totalAmount += Number(m.amount) || 0;
      }
    });
    return map;
  }, [familiesBranches, members]);

  const handleAdd = () => {
    if (!name.trim() || !headName.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى إدخال اسم العائلة/الفرع واسم المسؤول.' });
      return;
    }
    addFamilyBranch({ type, name: name.trim(), headName: headName.trim(), phone: phone.trim(), notes: notes.trim() });
    toast({ title: 'تم الحفظ', description: `تمت إضافة (${name.trim()}) بنجاح.` });
    setName('');
    setHeadName('');
    setPhone('');
    setNotes('');
    setOpenAdd(false);
  };

  const handleAssignMember = () => {
    const m = members.find((x) => x.id === assignMemberId);
    const fb = familiesBranches.find((x) => x.name === assignFamily);
    if (!m || !fb) {
      toast({ variant: 'destructive', title: 'تنبيه', description: 'اختر العضو والعائلة/الفرع أولاً.' });
      return;
    }
    updateMember({
      ...m,
      familyName: fb.type === 'family' ? fb.name : m.familyName,
      branchName: fb.type === 'branch' ? fb.name : m.branchName,
    });
    toast({ title: 'تم الربط', description: `تم ربط (${m.name}) بـ (${fb.name}).` });
  };

  const handleExport = () => {
    exportRowsToExcel(
      'العائلات_والفروع_آل_بوعوجة.xlsx',
      'العائلات والفروع',
      'بيانات العائلات والفروع',
      ['م', 'النوع', 'الاسم', 'العميد / المسؤول', 'الهاتف', 'عدد الأعضاء', 'إجمالي المساهمات'],
      familiesBranches.map((fb, idx) => [
        idx + 1,
        fb.type === 'branch' ? 'فرع' : 'عائلة',
        fb.name,
        fb.headName,
        fb.phone || '---',
        statsMap[fb.name]?.count || 0,
        statsMap[fb.name]?.totalAmount || 0,
      ])
    );
    toast({ title: 'تم التصدير', description: 'تم تصدير بيانات العائلات والفروع إلى Excel.' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <GitBranch className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">إدارة بيانات العائلات والفروع</h1>
            <p className="text-sm text-muted-foreground">تنظيم الفروع والأسر وربط الأعضاء بها ومتابعة مساهمات كل عائلة</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" />
            تصدير Excel
          </Button>
          <Dialog open={openAdd} onOpenChange={setOpenAdd}>
            <DialogTrigger asChild>
              <Button>
                <PlusCircle className="ml-2 h-4 w-4" />
                إضافة عائلة / فرع
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>إضافة عائلة أو فرع جديد</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-3">
                <div className="space-y-1.5">
                  <Label>التصنيف</Label>
                  <Select value={type} onValueChange={(v) => setType(v as 'family' | 'branch')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="family">عائلة / بيت</SelectItem>
                      <SelectItem value="branch">فرع رئيسي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>الاسم</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: عائلة جبريل" />
                </div>
                <div className="space-y-1.5">
                  <Label>كبير العائلة / مسؤول الفرع</Label>
                  <Input value={headName} onChange={(e) => setHeadName(e.target.value)} placeholder="الاسم الكامل للمندوب" />
                </div>
                <div className="space-y-1.5">
                  <Label>رقم الهاتف</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09XXXXXXXX" />
                </div>
                <div className="space-y-1.5">
                  <Label>ملاحظات</Label>
                  <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
                <Button onClick={handleAdd}>حفظ</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            ربط سريع لعضو بعائلة أو فرع
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select value={assignMemberId} onValueChange={setAssignMemberId}>
            <SelectTrigger><SelectValue placeholder="اختر العضو..." /></SelectTrigger>
            <SelectContent>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={assignFamily} onValueChange={setAssignFamily}>
            <SelectTrigger><SelectValue placeholder="اختر العائلة أو الفرع..." /></SelectTrigger>
            <SelectContent>
              {familiesBranches.map((fb) => (
                <SelectItem key={fb.id} value={fb.name}>
                  {fb.type === 'branch' ? 'فرع: ' : 'عائلة: '} {fb.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleAssignMember}>ربط العضو</Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">الاسم</TableHead>
                <TableHead className="text-right">المسؤول / المندوب</TableHead>
                <TableHead className="text-right">الهاتف</TableHead>
                <TableHead className="text-right">الأعضاء المرتبطون</TableHead>
                <TableHead className="text-right">إجمالي المساهمات</TableHead>
                <TableHead className="text-center">حذف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {familiesBranches.map((fb) => (
                <TableRow key={fb.id}>
                  <TableCell>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${fb.type === 'branch' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {fb.type === 'branch' ? 'فرع' : 'عائلة'}
                    </span>
                  </TableCell>
                  <TableCell className="font-bold">{fb.name}</TableCell>
                  <TableCell>{fb.headName}</TableCell>
                  <TableCell>{fb.phone || '---'}</TableCell>
                  <TableCell>{statsMap[fb.name]?.count || 0}</TableCell>
                  <TableCell className="font-bold">{(statsMap[fb.name]?.totalAmount || 0).toLocaleString()} د.ل</TableCell>
                  <TableCell className="text-center">
                    <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteFamilyBranch(fb.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
