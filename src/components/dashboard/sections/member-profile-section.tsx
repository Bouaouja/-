'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { UserSquare2, Search, Phone, Calendar, CreditCard, FileText, Save, IdCard, Users } from 'lucide-react';

export default function MemberProfileSection() {
  const { members, getMemberStatus, getSubscriptionFee, updateMember } = useFirebase();
  const {
    selectedMemberId,
    setSelectedMemberId,
    setActiveSection,
    openMemberStatement,
    familiesBranches,
    debts,
    attendanceRecords,
    vouchers,
  } = useAssociation();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [notes, setNotes] = useState('');

  const filteredMembers = useMemo(() => {
    if (!search.trim()) return members.slice(0, 30);
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.memberNumber || '').toLowerCase().includes(q) ||
        m.phone.includes(q)
    );
  }, [members, search]);

  const member = useMemo(() => {
    if (selectedMemberId) {
      const found = members.find((m) => m.id === selectedMemberId);
      if (found) return found;
    }
    return members[0] || null;
  }, [members, selectedMemberId]);

  useEffect(() => {
    if (member) {
      setFamilyName(member.familyName || '');
      setBranchName(member.branchName || '');
      setNationalId(member.nationalId || '');
      setBirthDate(member.birthDate || '');
      setNotes(member.notes || '');
    }
  }, [member]);

  const status = member
    ? getMemberStatus(member.amount, member.year, undefined, member.paymentDate, member.isCanceled)
    : null;

  const memberFinancials = useMemo(() => {
    if (!member) return { requiredTotal: 0, arrears: 0, manualDebtRemaining: 0 };
    const startY = parseInt(member.year, 10) || 2025;
    const curY = Math.max(2025, new Date().getFullYear());
    let req = 0;
    for (let y = startY; y <= curY; y++) {
      req += getSubscriptionFee(y.toString());
    }
    const arrears = member.isCanceled ? 0 : Math.max(0, req - (member.amount || 0));
    const manualDebtRemaining = debts
      .filter((d) => d.memberId === member.id)
      .reduce((s, d) => s + Math.max(0, d.amount - d.paidAmount), 0);
    return { requiredTotal: req, arrears, manualDebtRemaining };
  }, [member, getSubscriptionFee, debts]);

  const memberAttendance = useMemo(() => {
    if (!member) return [];
    return attendanceRecords
      .map((rec) => {
        const entry = rec.attendees.find((a) => a.memberId === member.id);
        return entry ? { ...rec, status: entry.status } : null;
      })
      .filter(Boolean) as Array<{ id: string; eventTitle: string; date: string; status: string }>;
  }, [member, attendanceRecords]);

  const memberVouchers = useMemo(() => {
    if (!member) return [];
    return vouchers.filter((v) => v.memberId === member.id || v.partyName === member.name);
  }, [member, vouchers]);

  const handleSaveDetails = () => {
    if (!member) return;
    updateMember({
      ...member,
      familyName,
      branchName,
      nationalId,
      birthDate,
      notes,
    });
    toast({ title: 'تم الحفظ', description: `تم تحديث الملف الشخصي للعضو ${member.name}.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <UserSquare2 className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الملف الشخصي المستقل للعضو</h1>
            <p className="text-sm text-muted-foreground">عرض شامل لبيانات العضو، العائلة، الاشتراكات، المستحقات وسجل الحضور</p>
          </div>
        </div>
        {member && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => openMemberStatement(member.id)}>
              <FileText className="ml-2 h-4 w-4" />
              كشف حساب العضو
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedMemberId(member.id);
                setActiveSection('membership-cards');
              }}
            >
              <IdCard className="ml-2 h-4 w-4" />
              بطاقة العضوية
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">اختيار العضو ({members.length})</CardTitle>
            <div className="relative mt-2">
              <Input
                placeholder="بحث بالاسم أو رقم العضوية..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="p-2 max-h-[520px] overflow-y-auto space-y-1">
            {filteredMembers.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMemberId(m.id)}
                className={`w-full text-right p-3 rounded-lg transition-colors border ${
                  member?.id === m.id
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'hover:bg-muted border-transparent'
                }`}
              >
                <div className="font-bold text-sm">{m.name}</div>
                <div className={`text-xs mt-0.5 flex justify-between ${member?.id === m.id ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                  <span>{m.memberNumber || 'بدون رقم'}</span>
                  <span>{m.familyName || m.year}</span>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-6">
          {member && status ? (
            <>
              <Card className="border-primary/20 shadow-md">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row justify-between gap-4 border-b pb-5">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src="/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg"
                          alt="شعار الجمعية"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold">{member.name}</h2>
                        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-1">
                          <span className="font-mono bg-muted px-2 py-0.5 rounded text-foreground font-semibold">
                            {member.memberNumber || 'غير مرقم'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5" /> {member.phone || '---'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" /> انضم عام {member.year}
                          </span>
                          {member.familyName && (
                            <span className="flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" /> {member.familyName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-left md:text-left">
                      <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold bg-muted ${status.color}`}>
                        {status.text}
                      </span>
                      <p className="text-xs text-muted-foreground mt-2">
                        آخر سداد: {member.paymentDate ? new Date(member.paymentDate).toLocaleDateString('ar-EG') : 'لا يوجد'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-5">
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                      <p className="text-xs text-muted-foreground">إجمالي المدفوع</p>
                      <p className="text-lg font-bold text-emerald-600">{member.amount.toLocaleString()} د.ل</p>
                    </div>
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                      <p className="text-xs text-muted-foreground">المطلوب التراكمي</p>
                      <p className="text-lg font-bold text-blue-600">{memberFinancials.requiredTotal.toLocaleString()} د.ل</p>
                    </div>
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <p className="text-xs text-muted-foreground">متأخرات الاشتراك</p>
                      <p className="text-lg font-bold text-red-600">{memberFinancials.arrears.toLocaleString()} د.ل</p>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <p className="text-xs text-muted-foreground">ديون خاصة متبقية</p>
                      <p className="text-lg font-bold text-amber-600">{memberFinancials.manualDebtRemaining.toLocaleString()} د.ل</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Tabs defaultValue="info">
                <TabsList className="grid grid-cols-3 w-full">
                  <TabsTrigger value="info">البيانات التفصيلية</TabsTrigger>
                  <TabsTrigger value="attendance">سجل الحضور ({memberAttendance.length})</TabsTrigger>
                  <TabsTrigger value="vouchers">الإيصالات ({memberVouchers.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="info">
                  <Card>
                    <CardContent className="p-6 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label>العائلة</Label>
                          <Input value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="مثال: عائلة عبد المالك" />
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
                        <div className="space-y-1.5">
                          <Label>الرقم الوطني</Label>
                          <Input value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="اختياري" />
                        </div>
                        <div className="space-y-1.5">
                          <Label>تاريخ الميلاد</Label>
                          <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>ملاحظات إدارية خاصة بالعضو</Label>
                        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
                      </div>
                      <Button onClick={handleSaveDetails}>
                        <Save className="ml-2 h-4 w-4" />
                        حفظ تحديثات الملف الشخصي
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="attendance">
                  <Card>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-right">الاجتماع / الفعالية</TableHead>
                            <TableHead className="text-right">التاريخ</TableHead>
                            <TableHead className="text-right">الحالة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {memberAttendance.length > 0 ? (
                            memberAttendance.map((a) => (
                              <TableRow key={a.id}>
                                <TableCell className="font-semibold">{a.eventTitle}</TableCell>
                                <TableCell>{a.date}</TableCell>
                                <TableCell>
                                  {a.status === 'present' ? 'حاضر ✅' : a.status === 'excused' ? 'بعذر 📝' : 'غائب ❌'}
                                </TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell colSpan={3} className="text-center h-24 text-muted-foreground">
                                لا توجد سجلات حضور مسجلة لهذا العضو.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="vouchers">
                  <Card>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-right">رقم السند</TableHead>
                            <TableHead className="text-right">النوع</TableHead>
                            <TableHead className="text-right">المبلغ</TableHead>
                            <TableHead className="text-right">التاريخ</TableHead>
                            <TableHead className="text-right">البيان</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {memberVouchers.length > 0 ? (
                            memberVouchers.map((v) => (
                              <TableRow key={v.id}>
                                <TableCell className="font-mono">{v.voucherNumber}</TableCell>
                                <TableCell>{v.type === 'receipt' ? 'سند قبض' : 'سند صرف'}</TableCell>
                                <TableCell className="font-bold">{v.amount.toLocaleString()} د.ل</TableCell>
                                <TableCell>{v.date}</TableCell>
                                <TableCell>{v.description}</TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                                لا توجد إيصالات مرتبطة بهذا العضو.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </>
          ) : (
            <Card>
              <CardContent className="p-12 text-center text-muted-foreground">
                لا يوجد أعضاء مسجلين لعرض الملف الشخصي.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
