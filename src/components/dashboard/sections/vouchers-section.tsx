'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import { getOfficialAssets, printOfficialDocument } from '@/lib/report-utils';
import { FileCheck2, PlusCircle, Printer, Trash2 } from 'lucide-react';

const METHOD_LABELS: Record<string, string> = {
  cash: 'نقداً',
  bank_transfer: 'تحويل مصرفي',
  check: 'صك مصرفي',
};

export default function VouchersSection() {
  const { members } = useFirebase();
  const { vouchers, addVoucher, deleteVoucher } = useAssociation();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [type, setType] = useState<'receipt' | 'payment'>('receipt');
  const [memberId, setMemberId] = useState('');
  const [partyName, setPartyName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer' | 'check'>('cash');
  const [description, setDescription] = useState('');

  const handleMemberPick = (id: string) => {
    setMemberId(id);
    const m = members.find((x) => x.id === id);
    if (m) setPartyName(m.name);
  };

  const handleSave = () => {
    const val = parseFloat(amount);
    if (!partyName.trim() || isNaN(val) || val <= 0 || !description.trim()) {
      toast({ variant: 'destructive', title: 'خطأ', description: 'أكمل اسم الجهة والمبلغ والبيان.' });
      return;
    }
    const created = addVoucher({
      type,
      partyName: partyName.trim(),
      memberId: memberId || undefined,
      amount: val,
      date,
      paymentMethod,
      description: description.trim(),
    });
    toast({ title: 'تم الإصدار', description: `تم إصدار ${type === 'receipt' ? 'سند قبض' : 'سند صرف'} رقم ${created.voucherNumber}` });
    setPartyName('');
    setMemberId('');
    setAmount('');
    setDescription('');
    setOpenAdd(false);
  };

  const handlePrint = async (v: (typeof vouchers)[number]) => {
    const assets = await getOfficialAssets();
    const isReceipt = v.type === 'receipt';
    const html = `
      <div class="doc-outer"><div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">الشؤون المالية والخزينة</p></div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" /></div>
          <div class="doc-meta"><div>رقم السند: <strong>${v.voucherNumber}</strong></div><div>التاريخ: <strong>${v.date}</strong></div><div>طريقة الدفع: <strong>${METHOD_LABELS[v.paymentMethod]}</strong></div></div>
        </div>
        <div class="doc-title">${isReceipt ? 'إيصال استلام نقدي (سند قبض)' : 'إذن صرف مالي (سند صرف)'}</div>
        <div style="border:1px solid #d1d5db;border-radius:8px;padding:16px;font-size:14px;line-height:2.1;background:#fafafa;">
          <div><strong>${isReceipt ? 'استلمنا من السيد / الجهة:' : 'يُصرف للسيد / الجهة:'}</strong> ${v.partyName}</div>
          <div><strong>مبلغ وقدره:</strong> <span style="font-size:17px;font-weight:800;color:#1e3a8a;">${v.amount.toLocaleString()} دينار ليبي (د.ل)</span></div>
          <div><strong>وذلك مقابل:</strong> ${v.description}</div>
          <div><strong>حرره الموظف:</strong> ${v.staffName}</div>
        </div>
        <div class="doc-signatures">
          <div class="doc-sig-box"><span>أمين الصندوق</span><div class="doc-stamp"><img src="${assets.treasurerStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
          <div class="doc-sig-box"><span>اعتماد إدارة الجمعية</span><div class="doc-stamp"><img src="${assets.adminStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
        </div>
        <div class="doc-footer"><span>جمعية آل بوعوجة</span><span>سند رسمي معتمد رقم ${v.voucherNumber}</span></div>
      </div></div>
    `;
    await printOfficialDocument(`${isReceipt ? 'سند قبض' : 'سند صرف'} - ${v.voucherNumber}`, html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FileCheck2 className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">إيصالات القبض والصرف</h1>
            <p className="text-sm text-muted-foreground">إصدار وطباعة سندات القبض وسندات الصرف الرسمية بالختم الأزرق</p>
          </div>
        </div>
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button><PlusCircle className="ml-2 h-4 w-4" /> إصدار سند قبض / صرف</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>إصدار إيصال مالي جديد</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="space-y-1">
                <Label>نوع السند</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="receipt">سند قبض (وارد للصندوق)</SelectItem>
                    <SelectItem value="payment">سند صرف (خارج من الصندوق)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>ربط بعضو (اختياري)</Label>
                <Select value={memberId} onValueChange={handleMemberPick}>
                  <SelectTrigger><SelectValue placeholder="اختر عضواً أو اكتب الاسم أدناه..." /></SelectTrigger>
                  <SelectContent>
                    {members.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>اسم المستفيد / الدافع</Label><Input value={partyName} onChange={(e) => setPartyName(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>المبلغ (د.ل)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
                <div className="space-y-1"><Label>التاريخ</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
              </div>
              <div className="space-y-1">
                <Label>طريقة الدفع</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">نقداً</SelectItem>
                    <SelectItem value="bank_transfer">تحويل مصرفي</SelectItem>
                    <SelectItem value="check">صك مصرفي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>البيان (وذلك مقابل)</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">إلغاء</Button></DialogClose>
              <Button onClick={handleSave}>اعتماد وإصدار السند</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">رقم السند</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">الجهة / الاسم</TableHead>
                <TableHead className="text-right">المبلغ</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">البيان</TableHead>
                <TableHead className="text-center">طباعة / حذف</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vouchers.length > 0 ? (
                vouchers.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-xs font-bold">{v.voucherNumber}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${v.type === 'receipt' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {v.type === 'receipt' ? 'سند قبض' : 'سند صرف'}
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold">{v.partyName}</TableCell>
                    <TableCell className="font-bold">{v.amount.toLocaleString()} د.ل</TableCell>
                    <TableCell>{v.date}</TableCell>
                    <TableCell>{v.description}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => handlePrint(v)}>
                          <Printer className="ml-1 h-4 w-4" /> طباعة
                        </Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteVoucher(v.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={7} className="text-center h-28 text-muted-foreground">لا توجد إيصالات قبض أو صرف صادرة حتى الآن.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
