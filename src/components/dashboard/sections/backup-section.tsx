'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { DatabaseBackup, Download, Upload, Trash2, Clock, CheckCircle2 } from 'lucide-react';

export default function BackupSection() {
  const {
    backupHistory,
    autoBackupConfig,
    setAutoBackupConfig,
    createBackupNow,
    restoreFromBackupJson,
    deleteBackupSnapshot,
  } = useAssociation();
  const { toast } = useToast();
  const [restoring, setRestoring] = useState(false);

  const handleDownloadSnapshot = (payloadJson: string | undefined, filename: string) => {
    if (!payloadJson) return;
    const blob = new Blob([payloadJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleManualBackup = () => {
    const snap = createBackupNow('manual', 'نسخة احتياطية يدوية كاملة');
    handleDownloadSnapshot(
      snap.payloadJson,
      `نسخة_احتياطية_آل_بوعوجة_${new Date().toISOString().slice(0, 10)}.json`
    );
    toast({ title: 'تم النسخ الاحتياطي', description: 'تم حفظ النسخة في السجل وتنزيل ملف JSON.' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const res = restoreFromBackupJson(text);
      toast({
        variant: res.success ? 'default' : 'destructive',
        title: res.success ? 'تمت الاستعادة' : 'خطأ',
        description: res.message,
      });
    } finally {
      setRestoring(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <DatabaseBackup className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">النسخ الاحتياطي التلقائي لقاعدة البيانات</h1>
            <p className="text-sm text-muted-foreground">جدولة النسخ الاحتياطي التلقائي وتنزيل واستعادة بيانات المنظومة بصيغة JSON</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer">
            <input type="file" accept="application/json,.json" className="hidden" onChange={handleRestoreFile} disabled={restoring} />
            <Button variant="outline" asChild>
              <span><Upload className="ml-2 h-4 w-4" /> استعادة من ملف JSON</span>
            </Button>
          </label>
          <Button onClick={handleManualBackup}>
            <Download className="ml-2 h-4 w-4" /> إنشاء وتحميل نسخة احتياطية الآن
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">إعدادات النسخ الاحتياطي التلقائي</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/20">
            <div>
              <p className="font-bold">تفعيل النسخ الاحتياطي التلقائي المجدول</p>
              <p className="text-xs text-muted-foreground">يحفظ تلقائياً نسخة شاملة من الأعضاء والعمليات والوحدات الإدارية</p>
            </div>
            <Switch
              checked={autoBackupConfig.enabled}
              onCheckedChange={(val) => {
                setAutoBackupConfig({ enabled: val });
                toast({ title: val ? 'تم التفعيل' : 'تم الإيقاف', description: val ? 'النسخ الاحتياطي التلقائي مفعّل الآن.' : 'تم إيقاف الجدولة التلقائية.' });
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="space-y-1.5">
              <Label>فترة التكرار التلقائي</Label>
              <Select
                value={String(autoBackupConfig.intervalHours)}
                onValueChange={(v) => setAutoBackupConfig({ intervalHours: parseInt(v, 10) })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">كل 6 ساعات</SelectItem>
                  <SelectItem value="12">كل 12 ساعة</SelectItem>
                  <SelectItem value="24">يومياً (كل 24 ساعة)</SelectItem>
                  <SelectItem value="168">أسبوعياً</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-sm flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">آخر نسخة احتياطية:</p>
                <p className="text-xs text-muted-foreground">
                  {autoBackupConfig.lastBackupAt ? new Date(autoBackupConfig.lastBackupAt).toLocaleString('ar-EG') : 'لم يتم أخذ نسخة بعد'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Clock className="h-5 w-5 text-primary" /> سجل النسخ الاحتياطية المحفوظة</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">التاريخ والوقت</TableHead>
                <TableHead className="text-right">الوصف</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">عدد الأعضاء</TableHead>
                <TableHead className="text-right">الحجم</TableHead>
                <TableHead className="text-center">تحميل / استعادة / حذف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {backupHistory.length > 0 ? (
                backupHistory.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="text-xs font-mono">{new Date(b.createdAt).toLocaleString('ar-EG')}</TableCell>
                    <TableCell className="font-semibold">{b.label}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${b.trigger === 'auto' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {b.trigger === 'auto' ? 'تلقائي' : 'يدوي'}
                      </span>
                    </TableCell>
                    <TableCell>{b.membersCount}</TableCell>
                    <TableCell>{Math.round(b.sizeBytes / 1024)} KB</TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadSnapshot(b.payloadJson, `backup_${b.createdAt.slice(0, 10)}.json`)}
                        >
                          <Download className="ml-1 h-4 w-4" /> تحميل
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (!b.payloadJson) return;
                            const r = restoreFromBackupJson(b.payloadJson);
                            toast({ title: r.success ? 'تمت الاستعادة' : 'خطأ', description: r.message });
                          }}
                        >
                          استعادة
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteBackupSnapshot(b.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground">لا توجد نسخ احتياطية محفوظة بعد.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
