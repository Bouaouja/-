'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { getOfficialAssets, printOfficialDocument } from '@/lib/report-utils';
import { CalendarDays, PlusCircle, Printer, Trash2 } from 'lucide-react';

export default function MeetingsSection() {
  const { meetings, addMeeting, deleteMeeting } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [meetingNumber, setMeetingNumber] = useState(`MTG-${new Date().getFullYear()}-01`);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [time, setTime] = useState('17:00');
  const [location, setLocation] = useState('مقر جمعية آل بوعوجة');
  const [chairperson, setChairperson] = useState('رئيس مجلس الإدارة');
  const [attendeesText, setAttendeesText] = useState('');
  const [agenda, setAgenda] = useState('');
  const [decisionsSummary, setDecisionsSummary] = useState('');

  const handleSave = () => {
    if (!title.trim() || !agenda.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى إدخال عنوان الاجتماع وجدول الأعمال.' });
      return;
    }
    addMeeting({
      meetingNumber: meetingNumber.trim(),
      title: title.trim(),
      date,
      time,
      location: location.trim(),
      chairperson: chairperson.trim(),
      attendeesText: attendeesText.trim(),
      agenda: agenda.trim(),
      decisionsSummary: decisionsSummary.trim(),
    });
    toast({ title: 'تم الحفظ', description: 'تم توثيق محضر الاجتماع بنجاح.' });
    setTitle('');
    setAgenda('');
    setDecisionsSummary('');
    setAttendeesText('');
    setOpenAdd(false);
  };

  const handlePrint = async (m: (typeof meetings)[number]) => {
    const assets = await getOfficialAssets();
    const html = `
      <div class="doc-outer"><div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">الأمانة العامة ومجلس الإدارة</p></div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" /></div>
          <div class="doc-meta"><div>رقم المحضر: <strong>${m.meetingNumber}</strong></div><div>التاريخ: <strong>${m.date}</strong></div><div>الساعة: <strong>${m.time}</strong></div></div>
        </div>
        <div class="doc-title">محضر اجتماع: ${m.title}</div>
        <div style="font-size:13px;line-height:1.9;">
          <p><strong>المكان:</strong> ${m.location} &nbsp;&nbsp;|&nbsp;&nbsp; <strong>رئيس الاجتماع:</strong> ${m.chairperson}</p>
          <p><strong>الحضور:</strong><br/>${(m.attendeesText || 'أعضاء مجلس الإدارة').replace(/\n/g, '<br/>')}</p>
          <p><strong>جدول الأعمال والمناقشات:</strong><br/>${m.agenda.replace(/\n/g, '<br/>')}</p>
          <p><strong>القرارات والتوصيات المعتمدة:</strong><br/>${(m.decisionsSummary || '---').replace(/\n/g, '<br/>')}</p>
        </div>
        <div class="doc-signatures">
          <div class="doc-sig-box"><span>مقرر الجلسة</span><div class="doc-sig-line">${m.createdBy}</div></div>
          <div class="doc-sig-box"><span>اعتماد إدارة الجمعية</span><div class="doc-stamp"><img src="${assets.adminStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
        </div>
        <div class="doc-footer"><span>جمعية آل بوعوجة</span><span>محضر رسمي موثق آلياً</span></div>
      </div></div>
    `;
    await printOfficialDocument(`محضر اجتماع - ${m.title}`, html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarDays className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">إدارة الاجتماعات والمحاضر</h1>
            <p className="text-sm text-muted-foreground">توثيق اجتماعات مجلس الإدارة والجمعية العمومية وطباعة المحاضر الرسمية</p>
          </div>
        </div>
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button><PlusCircle className="ml-2 h-4 w-4" /> تدوين محضر اجتماع</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>تدوين محضر اجتماع رسمي</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1"><Label>رقم المحضر</Label><Input value={meetingNumber} onChange={(e) => setMeetingNumber(e.target.value)} /></div>
                <div className="space-y-1"><Label>التاريخ</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                <div className="space-y-1"><Label>الساعة</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
              </div>
              <div className="space-y-1"><Label>عنوان الاجتماع</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: الاجتماع الدوري الثاني لمجلس الإدارة" /></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1"><Label>المكان</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} /></div>
                <div className="space-y-1"><Label>رئيس الجلسة</Label><Input value={chairperson} onChange={(e) => setChairperson(e.target.value)} /></div>
              </div>
              <div className="space-y-1"><Label>أسماء الحضور</Label><Textarea value={attendeesText} onChange={(e) => setAttendeesText(e.target.value)} rows={2} placeholder="اكتب أسماء الحاضرين..." /></div>
              <div className="space-y-1"><Label>جدول الأعمال والمناقشات</Label><Textarea value={agenda} onChange={(e) => setAgenda(e.target.value)} rows={3} /></div>
              <div className="space-y-1"><Label>التوصيات والقرارات المتخذة</Label><Textarea value={decisionsSummary} onChange={(e) => setDecisionsSummary(e.target.value)} rows={3} /></div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
              <Button onClick={handleSave}>اعتماد المحضر</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {meetings.length > 0 ? (
          meetings.map((m) => (
            <Card key={m.id}>
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded font-bold">{m.meetingNumber}</span>
                  <CardTitle className="text-xl mt-2">{m.title}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    {m.date} الساعة {m.time} • {m.location} • برئاسة: {m.chairperson}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handlePrint(m)}>
                    <Printer className="ml-1 h-4 w-4" /> طباعة المحضر
                  </Button>
                  <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteMeeting(m.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div><strong>جدول الأعمال:</strong> <span className="text-muted-foreground whitespace-pre-line">{m.agenda}</span></div>
                {m.decisionsSummary && (
                  <div className="p-3 rounded-lg bg-muted/50 border">
                    <strong>القرارات والتوصيات:</strong>
                    <p className="mt-1 whitespace-pre-line">{m.decisionsSummary}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card><CardContent className="p-12 text-center text-muted-foreground">لا توجد محاضر اجتماعات مسجلة حتى الآن.</CardContent></Card>
        )}
      </div>
    </div>
  );
}
