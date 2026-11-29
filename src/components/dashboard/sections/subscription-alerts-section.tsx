'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { BellRing, Save, MessageCircle, Clock } from 'lucide-react';

export default function SubscriptionAlertsSection() {
  const { members, getMemberStatus } = useFirebase();
  const { alertSettings, updateAlertSettings } = useAssociation();
  const { toast } = useToast();

  const [enabled, setEnabled] = useState(alertSettings.enabled);
  const [graceMonths, setGraceMonths] = useState(String(alertSettings.graceMonths || 5));
  const [reminderDay, setReminderDay] = useState(String(alertSettings.reminderDayOfMonth || 1));
  const [template, setTemplate] = useState(alertSettings.autoMessageTemplate);

  const dueAlerts = useMemo(() => {
    const threshold = parseInt(graceMonths, 10) || 5;
    const curYear = Math.max(2025, new Date().getFullYear()).toString();
    return members
      .filter((m) => !m.isCanceled)
      .map((m) => {
        const st = getMemberStatus(m.amount, m.year, curYear, m.paymentDate, m.isCanceled);
        let monthsSince = 0;
        if (m.paymentDate) {
          monthsSince = Math.floor(
            (Date.now() - new Date(m.paymentDate).getTime()) / (1000 * 60 * 60 * 24 * 30.44)
          );
        } else {
          monthsSince = 12;
        }
        return { member: m, st, monthsSince };
      })
      .filter((item) => !item.st.isFullyPaid || item.monthsSince >= threshold)
      .sort((a, b) => b.monthsSince - a.monthsSince);
  }, [members, graceMonths, getMemberStatus]);

  const handleSave = () => {
    updateAlertSettings({
      enabled,
      graceMonths: parseInt(graceMonths, 10) || 5,
      reminderDayOfMonth: parseInt(reminderDay, 10) || 1,
      autoMessageTemplate: template,
    });
    toast({ title: 'تم الحفظ', description: 'تم تحديث إعدادات الإشعارات التلقائية بمواعيد الاشتراكات.' });
  };

  const buildWaUrl = (m: (typeof dueAlerts)[number]['member'], year: string) => {
    const digits = (m.phone || '').replace(/[^\d]/g, '');
    const waPhone = digits.startsWith('09') && digits.length === 10 ? `218${digits.slice(1)}` : digits;
    const msg = template
      .replace(/\{الاسم\}/g, m.name)
      .replace(/\{السنة\}/g, year)
      .replace(/\{المبلغ\}/g, String(m.amount || 0));
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BellRing className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">إشعارات تلقائية بمواعيد الاشتراكات</h1>
          <p className="text-sm text-muted-foreground">تنبيهات ذكية لمواعيد استحقاق الاشتراكات وقائمة الأعضاء المطلوب تذكيرهم</p>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">ضبط قواعد التذكير التلقائي</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
            <div>
              <p className="font-bold text-sm">تفعيل مراقبة مواعيد الاشتراكات تلقائياً</p>
              <p className="text-xs text-muted-foreground">عرض التنبيهات في جرس الإشعارات أعلى الشاشة بشكل مستمر</p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>بدء التنبيه بعد انقضاء (أشهر بدون دفع)</Label>
              <Input type="number" value={graceMonths} onChange={(e) => setGraceMonths(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>يوم التذكير الشهري</Label>
              <Input type="number" min={1} max={28} value={reminderDay} onChange={(e) => setReminderDay(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>قالب رسالة التذكير</Label>
            <Textarea value={template} onChange={(e) => setTemplate(e.target.value)} rows={3} />
          </div>

          <Button onClick={handleSave}>
            <Save className="ml-2 h-4 w-4" /> حفظ إعدادات الإشعارات
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            الأعضاء المستحقون للتذكير ({dueAlerts.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">العضو</TableHead>
                <TableHead className="text-right">الهاتف</TableHead>
                <TableHead className="text-right">مدة الانقطاع</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-center">إرسال تذكير</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dueAlerts.length > 0 ? (
                dueAlerts.map(({ member, st, monthsSince }) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-bold">{member.name}</TableCell>
                    <TableCell dir="ltr" className="text-right">{member.phone || '---'}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${monthsSince >= 6 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                        {monthsSince} شهر
                      </span>
                    </TableCell>
                    <TableCell className={st.color}>{st.text}</TableCell>
                    <TableCell className="text-center">
                      {member.phone ? (
                        <a href={buildWaUrl(member, st.year)} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 h-8">
                            <MessageCircle className="ml-1 h-4 w-4" /> تذكير واتساب
                          </Button>
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">بدون رقم</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={5} className="text-center h-28 text-muted-foreground">لا توجد تنبيهات مستحقة حالياً.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
