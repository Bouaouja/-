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
import { Gavel, PlusCircle, Printer, Trash2, Archive } from 'lucide-react';

export default function DecisionsSection() {
  const { decisions, addDecision, updateDecisionStatus, deleteDecision } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [decisionNumber, setDecisionNumber] = useState(`قرار-${new Date().getFullYear()}/01`);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [body, setBody] = useState('');

  const handleSave = () => {
    if (!title.trim() || !body.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'يرجى كتابة عنوان ونص القرار الإداري.' });
      return;
    }
    addDecision({
      decisionNumber: decisionNumber.trim(),
      title: title.trim(),
      date,
      body: body.trim(),
      status: 'active',
    });
    toast({ title: 'تم الإصدار', description: 'تم تسجيل القرار الإداري في السجل الرسمي.' });
    setTitle('');
    setBody('');
    setOpenAdd(false);
  };

  const handlePrint = async (d: (typeof decisions)[number]) => {
    const assets = await getOfficialAssets();
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const html = `
      <div class="doc-outer"><div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">سجل القرارات الإدارية المعتمدة</p></div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" /></div>
          <div class="doc-meta"><div>رقم القرار: <strong>${esc(d.decisionNumber)}</strong></div><div>تاريخ الصدور: <strong>${esc(d.date)}</strong></div><div>جهة الإصدار: <strong>${esc(d.issuedBy)}</strong></div><div>الحالة: <strong>${d.status === 'active' ? 'ساري المفعول' : d.status === 'canceled' ? 'ملغي' : 'مؤرشف'}</strong></div></div>
        </div>
        <div class="doc-title">قرار إداري بشأن: ${esc(d.title)}</div>
        <div style="font-size:14px;line-height:2;padding:12px 6px;min-height:180px;overflow-wrap:anywhere;word-break:break-word;">
          ${esc(d.body).replace(/\n/g, '<br/>')}
        </div>
        <div class="doc-closing">
          <div class="doc-signatures">
            <div class="doc-sig-box"><span>أمين الصندوق</span><div class="doc-sig-slot"><img src="${assets.treasurerSignatureSrc}" alt="توقيع أمين الصندوق" class="doc-signature-img" /></div><div class="doc-stamp" style="transform: rotate(5deg);"><img src="${assets.treasurerStampSrc}" alt="ختم أمين الصندوق" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
            <div class="doc-sig-box"><span>اعتماد إدارة الجمعية</span><div class="doc-sig-slot"></div><div class="doc-stamp"><img src="${assets.adminStampSrc}" alt="ختم إدارة الجمعية" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
          </div>
          <div class="doc-footer"><span>جمعية آل بوعوجة</span><span>قرار إداري رسمي</span></div>
        </div>
      </div></div>
    `;
    await printOfficialDocument(`قرار إداري - ${d.decisionNumber}`, html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Gavel className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">سجل القرارات الإدارية</h1>
            <p className="text-sm text-muted-foreground">إصدار وأرشفة وطباعة القرارات الإدارية الرسمية المختومة لجمعية آل بوعوجة</p>
          </div>
        </div>
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button><PlusCircle className="ml-2 h-4 w-4" /> إصدار قرار إداري</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>إصدار قرار إداري جديد</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>رقم القرار</Label><Input value={decisionNumber} onChange={(e) => setDecisionNumber(e.target.value)} /></div>
                <div className="space-y-1"><Label>التاريخ</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              </div>
              <div className="space-y-1"><Label>موضوع القرار</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: تعديل موعد التحصيل الشهري" /></div>
              <div className="space-y-1"><Label>نص القرار</Label><Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="بعد الاطلاع على ميثاق الجمعية..." /></div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
              <Button onClick={handleSave}>إصدار القرار</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {decisions.length > 0 ? (
          decisions.map((d) => (
            <Card key={d.id}>
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded font-bold">{d.decisionNumber}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${d.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'}`}>
                      {d.status === 'active' ? 'ساري المفعول' : d.status === 'canceled' ? 'ملغي' : 'مؤرشف'}
                    </span>
                  </div>
                  <CardTitle className="text-xl mt-2">{d.title}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">تاريخ الصدور: {d.date} • جهة الإصدار: {d.issuedBy}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handlePrint(d)}>
                    <Printer className="ml-1 h-4 w-4" /> طباعة القرار
                  </Button>
                  {d.status === 'active' && (
                    <Button size="sm" variant="outline" onClick={() => updateDecisionStatus(d.id, 'archived')}>
                      <Archive className="ml-1 h-4 w-4" /> أرشفة
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteDecision(d.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed whitespace-pre-line">{d.body}</p>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card><CardContent className="p-12 text-center text-muted-foreground">لا توجد قرارات إدارية مسجلة حالياً.</CardContent></Card>
        )}
      </div>
    </div>
  );
}
