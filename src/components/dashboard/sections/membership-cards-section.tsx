'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { getOfficialAssets, printOfficialDocument, LOGO_PATH } from '@/lib/report-utils';
import { IdCard, Wand2, Printer, Search, Save } from 'lucide-react';

export default function MembershipCardsSection() {
  const { members, updateMember, getMemberStatus } = useFirebase();
  const { selectedMemberId, setSelectedMemberId } = useAssociation();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [customNum, setCustomNum] = useState('');
  const [adminStampUrl, setAdminStampUrl] = useState(LOGO_PATH);

  useEffect(() => {
    getOfficialAssets().then((assets) => {
      setAdminStampUrl(assets.adminStampSrc);
    });
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return members;
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.memberNumber || '').toLowerCase().includes(q)
    );
  }, [members, search]);

  const activeMember = useMemo(() => {
    if (selectedMemberId) {
      const f = members.find((m) => m.id === selectedMemberId);
      if (f) return f;
    }
    return members[0] || null;
  }, [members, selectedMemberId]);

  useEffect(() => {
    setCustomNum(activeMember?.memberNumber || '');
  }, [activeMember]);

  const handleAutoGenerateMissing = () => {
    let counter = members.filter((m) => m.memberNumber).length;
    let updatedCount = 0;
    members.forEach((m) => {
      if (!m.memberNumber) {
        counter += 1;
        const generated = `BW-${m.year || '2025'}-${String(counter).padStart(4, '0')}`;
        updateMember({ ...m, memberNumber: generated });
        updatedCount += 1;
      }
    });
    toast({
      title: 'تم الترقيم التلقائي',
      description: updatedCount > 0 ? `تم إصدار أرقام عضوية لـ ${updatedCount} عضو.` : 'جميع الأعضاء لديهم أرقام عضوية بالفعل.',
    });
  };

  const handleSaveNumber = () => {
    if (!activeMember || !customNum.trim()) return;
    updateMember({ ...activeMember, memberNumber: customNum.trim() });
    toast({ title: 'تم الحفظ', description: `تم اعتماد رقم العضوية ${customNum.trim()}` });
  };

  const handlePrintCard = async () => {
    if (!activeMember) return;
    const assets = await getOfficialAssets();
    const status = getMemberStatus(activeMember.amount, activeMember.year, undefined, activeMember.paymentDate, activeMember.isCanceled);

    const cardHtml = `
      <div style="display:flex;justify-content:center;padding:24px;">
        <div style="width:92mm;min-height:58mm;border:2px solid #1e3a8a;border-radius:12px;padding:14px 16px;background:linear-gradient(135deg,#ffffff 0%,#f0f6ff 100%);position:relative;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
          <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #1e3a8a;padding-bottom:8px;margin-bottom:10px;">
            <div>
              <div style="font-family:'Amiri',serif;font-size:18px;font-weight:700;color:#1e3a8a;">جمعية آل بوعوجة</div>
              <div style="font-size:10px;color:#475569;font-weight:700;">بطاقة عضوية رسمية</div>
            </div>
            <img src="${assets.logoSrc}" style="width:44px;height:44px;border-radius:50%;border:1px solid #1e3a8a;object-fit:contain;background:#fff;" />
          </div>
          <div style="font-size:12px;line-height:1.8;color:#0f172a;">
            <div><strong>الاسم:</strong> ${activeMember.name}</div>
            <div><strong>رقم العضوية:</strong> <span style="font-family:monospace;font-weight:800;color:#1e3a8a;">${activeMember.memberNumber || 'BW-2025-0001'}</span></div>
            <div><strong>العائلة / الفرع:</strong> ${activeMember.familyName || 'آل بوعوجة'}</div>
            <div><strong>سنة الانضمام:</strong> ${activeMember.year} &nbsp;|&nbsp; <strong>الهاتف:</strong> ${activeMember.phone || '---'}</div>
            <div><strong>حالة الاشتراك:</strong> ${status.text}</div>
          </div>
          <img src="${assets.adminStampSrc}" style="position:absolute;left:10px;bottom:8px;width:54px;height:54px;opacity:0.85;transform:rotate(-8deg);" />
        </div>
      </div>
    `;
    await printOfficialDocument(`بطاقة عضوية - ${activeMember.name}`, cardHtml);
  };

  const activeStatus = activeMember
    ? getMemberStatus(activeMember.amount, activeMember.year, undefined, activeMember.paymentDate, activeMember.isCanceled)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <IdCard className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">نظام أرقام العضوية والبطاقات</h1>
            <p className="text-sm text-muted-foreground">إصدار أرقام عضوية تسلسلية ومعاينة وطباعة بطاقة العضوية المعتمدة</p>
          </div>
        </div>
        <Button onClick={handleAutoGenerateMissing}>
          <Wand2 className="ml-2 h-4 w-4" />
          توليد أرقام تلقائي للأعضاء غير المرقمين
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-lg">قائمة أرقام العضوية</CardTitle>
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
          <CardContent className="p-0 max-h-[480px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">رقم العضوية</TableHead>
                  <TableHead className="text-center">اختيار</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((m) => (
                  <TableRow key={m.id} className={activeMember?.id === m.id ? 'bg-primary/5' : ''}>
                    <TableCell className="font-semibold">{m.name}</TableCell>
                    <TableCell className="font-mono text-xs">{m.memberNumber || 'غير مرقم'}</TableCell>
                    <TableCell className="text-center">
                      <Button size="sm" variant={activeMember?.id === m.id ? 'default' : 'outline'} onClick={() => setSelectedMemberId(m.id)}>
                        معاينة البطاقة
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="lg:col-span-6 space-y-4">
          {activeMember && activeStatus ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">معاينة بطاقة العضو</CardTitle>
                <Button onClick={handlePrintCard}>
                  <Printer className="ml-2 h-4 w-4" />
                  طباعة البطاقة
                </Button>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-2xl border-2 border-blue-900 bg-gradient-to-br from-white via-blue-50/40 to-blue-100/50 p-5 shadow-md relative overflow-hidden text-slate-900">
                  <div className="flex items-center justify-between border-b-2 border-blue-900 pb-3 mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-blue-900" style={{ fontFamily: 'Amiri, serif' }}>
                        جمعية آل بوعوجة
                      </h3>
                      <p className="text-xs font-semibold text-slate-600">بطاقة عضوية رسمية معتمدة</p>
                    </div>
                    <img
                      src={LOGO_PATH}
                      alt="شعار الجمعية"
                      className="w-14 h-14 rounded-full border border-blue-900 object-contain bg-white p-0.5"
                    />
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <p><strong>الاسم:</strong> {activeMember.name}</p>
                    <p>
                      <strong>رقم العضوية:</strong>{' '}
                      <span className="font-mono font-bold text-blue-800">{activeMember.memberNumber || 'غير مخصص'}</span>
                    </p>
                    <p><strong>العائلة / الفرع:</strong> {activeMember.familyName || 'آل بوعوجة'} {activeMember.branchName ? `— ${activeMember.branchName}` : ''}</p>
                    <p><strong>سنة الانضمام:</strong> {activeMember.year} | <strong>الهاتف:</strong> {activeMember.phone || '---'}</p>
                    <p><strong>حالة الاشتراك:</strong> {activeStatus.text}</p>
                  </div>
                  <img
                    src={adminStampUrl}
                    alt="ختم الجمعية"
                    className="w-16 h-16 object-contain absolute left-4 bottom-3 opacity-85 -rotate-6 pointer-events-none"
                  />
                </div>

                <div className="flex gap-2 items-end">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground">تعديل رقم العضوية يدوياً</label>
                    <Input value={customNum} onChange={(e) => setCustomNum(e.target.value)} className="font-mono" placeholder="BW-2025-0001" />
                  </div>
                  <Button variant="outline" onClick={handleSaveNumber}>
                    <Save className="ml-2 h-4 w-4" />
                    حفظ الرقم
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-12 text-center text-muted-foreground">اختر عضواً لمعاينة بطاقته.</CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
