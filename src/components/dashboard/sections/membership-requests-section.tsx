'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { exportRowsToExcel } from '@/lib/report-utils';
import { UserPlus, CheckCircle2, XCircle, Clock, Trash2, FileSpreadsheet, Search } from 'lucide-react';

export default function MembershipRequestsSection() {
  const {
    membershipRequests,
    familiesBranches,
    addMembershipRequest,
    updateMembershipRequestStatus,
    deleteMembershipRequest,
  } = useAssociation();
  const { toast } = useToast();

  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const [openAdd, setOpenAdd] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [requestedYear, setRequestedYear] = useState(Math.max(2025, new Date().getFullYear()).toString());
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    return membershipRequests.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.phone.includes(q) ||
          (r.familyName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [membershipRequests, filter, search]);

  const counts = useMemo(() => {
    return {
      all: membershipRequests.length,
      pending: membershipRequests.filter((r) => r.status === 'pending').length,
      approved: membershipRequests.filter((r) => r.status === 'approved').length,
      rejected: membershipRequests.filter((r) => r.status === 'rejected').length,
    };
  }, [membershipRequests]);

  const handleSubmit = () => {
    if (!name.trim() || !phone.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الاسم ورقم الهاتف مطلوبان.' });
      return;
    }
    addMembershipRequest({
      name: name.trim(),
      phone: phone.trim(),
      familyName: familyName.trim() || 'غير محدد',
      branchName: branchName.trim() || 'الفرع الرئيسي',
      nationalId: nationalId.trim(),
      requestedYear,
      notes: notes.trim(),
    });
    toast({ title: 'تمت الإضافة', description: 'تم تسجيل طلب العضوية الجديد بنجاح.' });
    setName('');
    setPhone('');
    setFamilyName('');
    setBranchName('');
    setNationalId('');
    setNotes('');
    setOpenAdd(false);
  };

  const handleApprove = (id: string, applicantName: string) => {
    updateMembershipRequestStatus(id, 'approved');
    toast({
      title: 'تم قبول الطلب',
      description: `تم قبول (${applicantName}) وإدراجه في سجل الأعضاء برقم عضوية تلقائي.`,
    });
  };

  const handleReject = (id: string, applicantName: string) => {
    updateMembershipRequestStatus(id, 'rejected');
    toast({ title: 'تم رفض الطلب', description: `تم رفض طلب (${applicantName}).` });
  };

  const handleExport = () => {
    exportRowsToExcel(
      'طلبات_العضوية_آل_بوعوجة.xlsx',
      'طلبات العضوية',
      'سجل طلبات العضوية الجديدة',
      ['م', 'الاسم', 'الهاتف', 'العائلة', 'الفرع', 'سنة الانضمام', 'الحالة', 'تاريخ الطلب'],
      filtered.map((r, i) => [
        i + 1,
        r.name,
        r.phone,
        r.familyName,
        r.branchName,
        r.requestedYear,
        r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة',
        new Date(r.createdAt).toLocaleDateString('ar-EG'),
      ])
    );
    toast({ title: 'تم التصدير', description: 'تم تصدير سجل طلبات العضوية إلى Excel.' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <UserPlus className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">إدارة طلبات العضوية الجديدة</h1>
            <p className="text-sm text-muted-foreground">مراجعة طلبات الانتساب والموافقة عليها وإصدار أرقام العضوية تلقائياً</p>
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
                <UserPlus className="ml-2 h-4 w-4" />
                تسجيل طلب جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>تسجيل طلب عضوية جديدة</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-3">
                <div className="space-y-1.5">
                  <Label>الاسم الرباعي الكامل</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم الكامل للمتقدم" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>رقم الهاتف</Label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09XXXXXXXX" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>الرقم الوطني (اختياري)</Label>
                    <Input value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="اختياري" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>العائلة</Label>
                    <Input value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="اسم العائلة" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>الفرع</Label>
                    <Select value={branchName} onValueChange={setBranchName}>
                      <SelectTrigger>
                        <SelectValue placeholder="اختر الفرع" />
                      </SelectTrigger>
                      <SelectContent>
                        {familiesBranches.map((fb) => (
                          <SelectItem key={fb.id} value={fb.name}>
                            {fb.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>سنة الانضمام المطلوبة</Label>
                  <Input value={requestedYear} onChange={(e) => setRequestedYear(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>ملاحظات</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="أي ملاحظات إضافية" />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">إلغاء</Button>
                </DialogClose>
                <Button onClick={handleSubmit}>حفظ الطلب</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">إجمالي الطلبات</p><p className="text-2xl font-bold mt-1">{counts.all}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-amber-600">قيد الانتظار</p><p className="text-2xl font-bold mt-1 text-amber-600">{counts.pending}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-emerald-600">الطلبات المقبولة</p><p className="text-2xl font-bold mt-1 text-emerald-600">{counts.approved}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-destructive">الطلبات المرفوضة</p><p className="text-2xl font-bold mt-1 text-destructive">{counts.rejected}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row justify-between gap-4 items-stretch md:items-center">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}>
              <TabsList className="grid grid-cols-4">
                <TabsTrigger value="all">الكل ({counts.all})</TabsTrigger>
                <TabsTrigger value="pending">قيد الانتظار ({counts.pending})</TabsTrigger>
                <TabsTrigger value="approved">مقبول ({counts.approved})</TabsTrigger>
                <TabsTrigger value="rejected">مرفوض ({counts.rejected})</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative w-full md:w-72">
              <Input
                placeholder="بحث بالاسم أو الهاتف أو العائلة..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">م</TableHead>
                  <TableHead className="text-right">المتقدم</TableHead>
                  <TableHead className="text-right">الهاتف</TableHead>
                  <TableHead className="text-right">العائلة / الفرع</TableHead>
                  <TableHead className="text-right">سنة الانضمام</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-center">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length > 0 ? (
                  filtered.map((req, idx) => (
                    <TableRow key={req.id}>
                      <TableCell>{idx + 1}</TableCell>
                      <TableCell>
                        <div className="font-bold">{req.name}</div>
                        {req.notes && <div className="text-xs text-muted-foreground">{req.notes}</div>}
                      </TableCell>
                      <TableCell dir="ltr" className="text-right">{req.phone}</TableCell>
                      <TableCell>{req.familyName} — {req.branchName}</TableCell>
                      <TableCell>{req.requestedYear}</TableCell>
                      <TableCell>
                        {req.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                            <Clock className="h-3.5 w-3.5" /> قيد الانتظار
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" /> مقبول
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-800">
                            <XCircle className="h-3.5 w-3.5" /> مرفوض
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          {req.status === 'pending' && (
                            <>
                              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 h-8" onClick={() => handleApprove(req.id, req.name)}>
                                قبول واعتماد
                              </Button>
                              <Button size="sm" variant="destructive" className="h-8" onClick={() => handleReject(req.id, req.name)}>
                                رفض
                              </Button>
                            </>
                          )}
                          <Button size="icon" variant="ghost" className="text-destructive h-8 w-8" onClick={() => deleteMembershipRequest(req.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-28 text-muted-foreground">
                      لا توجد طلبات عضوية مطابقة حالياً.
                    </TableCell>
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
