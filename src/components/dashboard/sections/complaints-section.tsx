'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { MessageSquareWarning, PlusCircle, CheckCircle2, Clock, Trash2, Reply } from 'lucide-react';

export default function ComplaintsSection() {
  const { complaints, addComplaint, updateComplaint, deleteComplaint } = useAssociation();
  const { toast } = useToast();

  const [filter, setFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved'>('all');
  const [openAdd, setOpenAdd] = useState(false);

  const [senderName, setSenderName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<'complaint' | 'suggestion'>('suggestion');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');

  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<'in_progress' | 'resolved'>('resolved');

  const filtered = useMemo(() => {
    if (filter === 'all') return complaints;
    return complaints.filter((c) => c.status === filter);
  }, [complaints, filter]);

  const handleAdd = () => {
    if (!senderName.trim() || !subject.trim() || !details.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'الاسم والموضوع والتفاصيل مطلوبة.' });
      return;
    }
    addComplaint({ senderName: senderName.trim(), phone: phone.trim(), type, subject: subject.trim(), details: details.trim() });
    toast({ title: 'تم التسجيل', description: 'تمت إضافة الشكوى / الاقتراح بنجاح.' });
    setSenderName('');
    setPhone('');
    setSubject('');
    setDetails('');
    setOpenAdd(false);
  };

  const handleSendReply = () => {
    if (!replyTargetId) return;
    updateComplaint(replyTargetId, { reply: replyText.trim(), status: replyStatus });
    toast({ title: 'تم التحديث', description: 'تم حفظ الرد وتحديث الحالة.' });
    setReplyTargetId(null);
    setReplyText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <MessageSquareWarning className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">إدارة الشكاوى والاقتراحات</h1>
            <p className="text-sm text-muted-foreground">متابعة مقترحات الأعضاء والشكاوى والرد الإداري عليها</p>
          </div>
        </div>
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="ml-2 h-4 w-4" />
              إضافة شكوى / اقتراح
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>تسجيل شكوى أو اقتراح</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="space-y-1">
                <Label>النوع</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="suggestion">اقتراح تطويري</SelectItem>
                    <SelectItem value="complaint">شكوى</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>اسم المرسل</Label>
                <Input value={senderName} onChange={(e) => setSenderName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>رقم الهاتف</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>الموضوع</Label>
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>التفاصيل</Label>
                <Textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
              <Button onClick={handleAdd}>حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}>
        <TabsList>
          <TabsTrigger value="all">الكل ({complaints.length})</TabsTrigger>
          <TabsTrigger value="open">جديدة ({complaints.filter((c) => c.status === 'open').length})</TabsTrigger>
          <TabsTrigger value="in_progress">قيد المعالجة ({complaints.filter((c) => c.status === 'in_progress').length})</TabsTrigger>
          <TabsTrigger value="resolved">مغلقة ({complaints.filter((c) => c.status === 'resolved').length})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-4">
        {filtered.length > 0 ? (
          filtered.map((c) => (
            <Card key={c.id}>
              <CardHeader className="pb-2 flex flex-row items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.type === 'complaint' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                      {c.type === 'complaint' ? 'شكوى' : 'اقتراح'}
                    </span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${c.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {c.status === 'resolved' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {c.status === 'resolved' ? 'تمت المعالجة' : c.status === 'in_progress' ? 'قيد المعالجة' : 'مفتوحة'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mt-2">{c.subject}</h3>
                  <p className="text-xs text-muted-foreground">
                    من: {c.senderName} {c.phone ? `(${c.phone})` : ''} • {new Date(c.createdAt).toLocaleDateString('ar-EG')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setReplyTargetId(c.id);
                      setReplyText(c.reply || '');
                      setReplyStatus(c.status === 'in_progress' ? 'in_progress' : 'resolved');
                    }}
                  >
                    <Reply className="ml-1 h-4 w-4" /> رد / معالجة
                  </Button>
                  <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteComplaint(c.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed">{c.details}</p>
                {c.reply && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-sm">
                    <p className="font-bold text-emerald-700 mb-1">رد الإدارة ({c.repliedBy || 'الإدارة'}):</p>
                    <p>{c.reply}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-12 text-center text-muted-foreground">لا توجد شكاوى أو اقتراحات في هذا التصنيف.</CardContent>
          </Card>
        )}
      </div>

      <Dialog open={Boolean(replyTargetId)} onOpenChange={(o) => !o && setReplyTargetId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>الرد على الشكوى / الاقتراح</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>تحديث الحالة</Label>
              <Select value={replyStatus} onValueChange={(v) => setReplyStatus(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="in_progress">قيد المعالجة</SelectItem>
                  <SelectItem value="resolved">تمت المعالجة والإغلاق</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>نص الرد الإداري</Label>
              <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyTargetId(null)}>إلغاء</Button>
            <Button onClick={handleSendReply}>حفظ الرد</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
