'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { useToast } from '@/hooks/use-toast';
import {
  exportRowsToExcel,
  exportHtmlToPdf,
  getOfficialAssets,
  printOfficialDocument,
} from '@/lib/report-utils';
import { FileSpreadsheet, FileDown, Printer, ReceiptText, Search } from 'lucide-react';

export default function MemberStatementSection() {
  const { members, getSubscriptionFee, getMemberStatus } = useFirebase();
  const { selectedMemberId, setSelectedMemberId, debts, vouchers } = useAssociation();
  const { toast } = useToast();
  const [search, setSearch] = useState('');

  const member = useMemo(() => {
    if (selectedMemberId) {
      const f = members.find((m) => m.id === selectedMemberId);
      if (f) return f;
    }
    return members[0] || null;
  }, [members, selectedMemberId]);

  const filteredDropdown = useMemo(() => {
    if (!search.trim()) return members;
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.memberNumber || '').toLowerCase().includes(q)
    );
  }, [members, search]);

  const statementRows = useMemo(() => {
    if (!member) return [];
    const startY = parseInt(member.year, 10) || 2025;
    const curY = Math.max(2025, new Date().getFullYear());
    const rows: Array<{
      date: string;
      description: string;
      debit: number;
      credit: number;
      balance: number;
    }> = [];

    let running = 0;
    for (let y = startY; y <= curY; y++) {
      const fee = getSubscriptionFee(y.toString());
      running -= fee;
      rows.push({
        date: `${y}-01-01`,
        description: `استحقاق اشتراك عام ${y}`,
        debit: fee,
        credit: 0,
        balance: running,
      });
    }

    if (member.amount > 0) {
      running += member.amount;
      rows.push({
        date: member.paymentDate ? member.paymentDate.slice(0, 10) : 'مسجل',
        description: 'إجمالي مدفوعات الاشتراكات المسجلة',
        debit: 0,
        credit: member.amount,
        balance: running,
      });
    }

    debts
      .filter((d) => d.memberId === member.id)
      .forEach((d) => {
        running -= d.amount;
        rows.push({
          date: d.dueDate,
          description: `التزام خاص: ${d.title}`,
          debit: d.amount,
          credit: 0,
          balance: running,
        });
        if (d.paidAmount > 0) {
          running += d.paidAmount;
          rows.push({
            date: d.dueDate,
            description: `سداد جزئي/كلي: ${d.title}`,
            debit: 0,
            credit: d.paidAmount,
            balance: running,
          });
        }
      });

    vouchers
      .filter((v) => v.memberId === member.id)
      .forEach((v) => {
        if (v.type === 'receipt') {
          rows.push({
            date: v.date,
            description: `إيصال قبض رقم ${v.voucherNumber}: ${v.description}`,
            debit: 0,
            credit: v.amount,
            balance: running,
          });
        }
      });

    return rows;
  }, [member, getSubscriptionFee, debts, vouchers]);

  const finalBalance = statementRows.length > 0 ? statementRows[statementRows.length - 1].balance : 0;

  const buildPrintableHtml = async () => {
    if (!member) return '';
    const assets = await getOfficialAssets();
    const status = getMemberStatus(member.amount, member.year, undefined, member.paymentDate, member.isCanceled);
    const rowsHtml = statementRows
      .map(
        (r, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${r.date}</td>
          <td>${r.description}</td>
          <td>${r.debit > 0 ? `${r.debit.toLocaleString()} د.ل` : '---'}</td>
          <td>${r.credit > 0 ? `${r.credit.toLocaleString()} د.ل` : '---'}</td>
          <td style="font-weight:700;color:${r.balance < 0 ? '#dc2626' : '#166534'};">${r.balance.toLocaleString()} د.ل</td>
        </tr>`
      )
      .join('');

    return `
      <div class="doc-outer"><div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">كشف حساب عضو تفصيلي</p></div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" /></div>
          <div class="doc-meta"><div>رقم العضوية: <strong>${member.memberNumber || '---'}</strong></div><div>سنة الانضمام: <strong>${member.year}</strong></div><div>التاريخ: <strong>${new Date().toLocaleDateString('ar-EG')}</strong></div></div>
        </div>
        <div class="doc-title">كشف حساب السيد: ${member.name}</div>
        <p style="font-size:12.5px;margin:8px 0;"><strong>الحالة الحالية:</strong> ${status.text} &nbsp;|&nbsp; <strong>الهاتف:</strong> ${member.phone || '---'} &nbsp;|&nbsp; <strong>صافي الرصيد:</strong> ${finalBalance.toLocaleString()} د.ل</p>
        <table class="doc-table">
          <thead><tr><th>م</th><th>التاريخ</th><th>البيان</th><th>مدين (مستحق)</th><th>دائن (مدفوع)</th><th>الرصيد</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="doc-signatures">
          <div class="doc-sig-box"><span>أمين الصندوق</span><div class="doc-stamp"><img src="${assets.treasurerStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
          <div class="doc-sig-box"><span>اعتماد إدارة الجمعية</span><div class="doc-stamp"><img src="${assets.adminStampSrc}" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
        </div>
        <div class="doc-footer"><span>جمعية آل بوعوجة</span><span>كشف حساب مالي معتمد</span></div>
      </div></div>
    `;
  };

  const handlePrint = async () => {
    if (!member) return;
    const html = await buildPrintableHtml();
    await printOfficialDocument(`كشف حساب - ${member.name}`, html);
  };

  const handlePdf = async () => {
    if (!member) return;
    const html = await buildPrintableHtml();
    await exportHtmlToPdf(`كشف_حساب_${member.name}.pdf`, html);
    toast({ title: 'تم التحميل', description: 'تم إنشاء ملف PDF لكشف الحساب.' });
  };

  const handleExcel = () => {
    if (!member) return;
    exportRowsToExcel(
      `كشف_حساب_${member.name}.xlsx`,
      'كشف الحساب',
      `كشف حساب العضو: ${member.name}`,
      ['م', 'التاريخ', 'البيان', 'مدين (مستحق)', 'دائن (مدفوع)', 'الرصيد'],
      statementRows.map((r, i) => [i + 1, r.date, r.description, r.debit, r.credit, r.balance])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ReceiptText className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">كشف حساب لكل عضو</h1>
            <p className="text-sm text-muted-foreground">مراجعة المستحقات والمدفوعات والرصيد النهائي لأي عضو مع الطباعة والتصدير</p>
          </div>
        </div>
        {member && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleExcel}>
              <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" /> Excel
            </Button>
            <Button variant="outline" onClick={handlePdf}>
              <FileDown className="ml-2 h-4 w-4 text-primary" /> PDF
            </Button>
            <Button onClick={handlePrint}>
              <Printer className="ml-2 h-4 w-4" /> طباعة الكشف
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Input placeholder="تصفية قائمة الأعضاء..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          </div>
          <Select value={member?.id || ''} onValueChange={setSelectedMemberId}>
            <SelectTrigger><SelectValue placeholder="اختر العضو..." /></SelectTrigger>
            <SelectContent>
              {filteredDropdown.map((m) => (
                <SelectItem key={m.id} value={m.id}>{m.name} {m.memberNumber ? `(${m.memberNumber})` : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {member && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>كشف حساب: {member.name}</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                رقم العضوية: {member.memberNumber || 'غير مرقم'} • سنة الانضمام: {member.year}
              </p>
            </div>
            <div className="text-left">
              <p className="text-xs text-muted-foreground">صافي الرصيد</p>
              <p className={`text-xl font-black ${finalBalance < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                {finalBalance < 0 ? `عليه ${Math.abs(finalBalance).toLocaleString()} د.ل` : `رصيد دائن ${finalBalance.toLocaleString()} د.ل`}
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">م</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">البيان</TableHead>
                  <TableHead className="text-right">مدين (مستحق)</TableHead>
                  <TableHead className="text-right">دائن (مدفوع)</TableHead>
                  <TableHead className="text-right">الرصيد التراكمي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {statementRows.map((row, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell className="font-mono text-xs">{row.date}</TableCell>
                    <TableCell className="font-semibold">{row.description}</TableCell>
                    <TableCell className="text-red-600">{row.debit > 0 ? `${row.debit.toLocaleString()} د.ل` : '---'}</TableCell>
                    <TableCell className="text-emerald-600">{row.credit > 0 ? `${row.credit.toLocaleString()} د.ل` : '---'}</TableCell>
                    <TableCell className={`font-bold ${row.balance < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {row.balance.toLocaleString()} د.ل
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
