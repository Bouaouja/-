'use client';

import { useState, useEffect } from 'react';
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
import type { AttendanceEntry } from '@/lib/types';
import { exportRowsToExcel } from '@/lib/report-utils';
import { ClipboardCheck, PlusCircle, Trash2, CheckCheck, FileSpreadsheet } from 'lucide-react';

export default function AttendanceSection() {
  const { members } = useFirebase();
  const { attendanceRecords, addAttendanceRecord, deleteAttendanceRecord } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventType, setEventType] = useState<'general_assembly' | 'board_meeting' | 'tribal_meeting' | 'activity'>('general_assembly');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [entries, setEntries] = useState<Record<string, 'present' | 'absent' | 'excused'>>({});

  useEffect(() => {
    const initial: Record<string, 'present' | 'absent' | 'excused'> = {};
    members.forEach((m) => {
      initial[m.id] = entries[m.id] || 'present';
    });
    setEntries(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members.length]);

  const markAll = (status: 'present' | 'absent') => {
    const next: Record<string, 'present' | 'absent' | 'excused'> = {};
    members.forEach((m) => {
      next[m.id] = status;
    });
    setEntries(next);
  };

  const handleSave = () => {
    if (!eventTitle.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'أدخل عنوان الاجتماع أو الفعالية.' });
      return;
    }
    const attendees: AttendanceEntry[] = members.map((m) => ({
      memberId: m.id,
      memberName: m.name,
      status: entries[m.id] || 'absent',
    }));
    addAttendanceRecord({ eventTitle: eventTitle.trim(), eventType, date, attendees });
    toast({ title: 'تم الحفظ', description: 'تم تسجيل كشف الحضور والغياب بنجاح.' });
    setEventTitle('');
    setOpenAdd(false);
  };

  const handleExportRecord = (rec: (typeof attendanceRecords)[number]) => {
    exportRowsToExcel(
      `حضور_${rec.date}.xlsx`,
      'الحضور والغياب',
      `كشف حضور: ${rec.eventTitle}`,
      ['م', 'اسم العضو', 'الحالة'],
      rec.attendees.map((a, idx) => [
        idx + 1,
        a.memberName,
        a.status === 'present' ? 'حاضر' : a.status === 'excused' ? 'بعذر' : 'غائب',
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">سجل الحضور والغياب</h1>
            <p className="text-sm text-muted-foreground">توثيق حضور وغياب الأعضاء في اجتماعات الجمعية العمومية واللقاءات القبلية</p>
          </div>
        </div>

        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="ml-2 h-4 w-4" />
              تسجيل كشف حضور جديد
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>تسجيل الحضور والغياب</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1.5 md:col-span-2">
                  <Label>عنوان الاجتماع / المناسبة</Label>
                  <Input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="مثال: اجتماع الجمعية العمومية السنوي" />
                </div>
                <div className="space-y-1.5">
                  <Label>التاريخ</Label>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Select value={eventType} onValueChange={(v) => setEventType(v as any)}>
                  <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general_assembly">جمعية عمومية</SelectItem>
                    <SelectItem value="board_meeting">مجلس الإدارة</SelectItem>
                    <SelectItem value="tribal_meeting">لقاء قبلي</SelectItem>
                    <SelectItem value="activity">نشاط اجتماعي</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => markAll('present')}>
                    <CheckCheck className="ml-1 h-4 w-4 text-emerald-600" /> الكل حاضر
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => markAll('absent')}>
                    الكل غائب
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">العضو</TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell className="text-center">
                          <div className="inline-flex gap-1">
                            {(['present', 'excused', 'absent'] as const).map((st) => (
                              <Button
                                key={st}
                                type="button"
                                size="sm"
                                variant={entries[m.id] === st ? 'default' : 'outline'}
                                className="h-7 text-xs px-2"
                                onClick={() => setEntries((prev) => ({ ...prev, [m.id]: st }))}
                              >
                                {st === 'present' ? 'حاضر' : st === 'excused' ? 'بعذر' : 'غائب'}
                              </Button>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
              <Button onClick={handleSave}>اعتماد وحفظ الكشف</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {attendanceRecords.length > 0 ? (
          attendanceRecords.map((rec) => {
            const presentCount = rec.attendees.filter((a) => a.status === 'present').length;
            const excusedCount = rec.attendees.filter((a) => a.status === 'excused').length;
            const absentCount = rec.attendees.filter((a) => a.status === 'absent').length;
            const pct = rec.attendees.length ? Math.round((presentCount / rec.attendees.length) * 100) : 0;

            return (
              <Card key={rec.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <div>
                    <CardTitle className="text-lg">{rec.eventTitle}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      التاريخ: {rec.date} • المسجل: {rec.recordedBy} • نسبة الحضور: {pct}%
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleExportRecord(rec)}>
                      <FileSpreadsheet className="ml-1 h-4 w-4 text-emerald-600" /> Excel
                    </Button>
                    <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteAttendanceRecord(rec.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3 text-sm">
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold">حاضر: {presentCount}</span>
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-bold">بعذر: {excusedCount}</span>
                  <span className="px-3 py-1 rounded-full bg-red-100 text-red-800 font-bold">غائب: {absentCount}</span>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card>
            <CardContent className="p-12 text-center text-muted-foreground">
              لا توجد سجلات حضور وغياب مسجلة حتى الآن.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
