'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { useAssociation } from '@/lib/association-store';
import { exportRowsToExcel, getOfficialAssets, paginateDocumentItems, printOfficialDocument } from '@/lib/report-utils';
import { BookOpenCheck, Search, FileSpreadsheet, Printer } from 'lucide-react';

export default function FinancialLedgerSection() {
  const { members, expenses } = useFirebase();
  const { revenues } = useAssociation();

  const [search, setSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<'all' | 'in' | 'out'>('all');

  const ledger = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      source: string;
      description: string;
      direction: 'in' | 'out';
      amount: number;
      actor: string;
    }> = [];

    members
      .filter((m) => m.amount > 0)
      .forEach((m) => {
        items.push({
          id: `mem-${m.id}`,
          date: m.paymentDate ? m.paymentDate.slice(0, 10) : `${m.year}-01-01`,
          source: 'اشتراك عضو',
          description: `مدفوعات اشتراك: ${m.name}`,
          direction: 'in',
          amount: m.amount,
          actor: 'الصندوق',
        });
      });

    revenues.forEach((r) => {
      items.push({
        id: `rev-${r.id}`,
        date: r.date,
        source: 'إيراد / تبرع',
        description: `${r.title} (${r.sourceName})`,
        direction: 'in',
        amount: r.amount,
        actor: r.staffName,
      });
    });

    expenses.forEach((e) => {
      items.push({
        id: `exp-${e.id}`,
        date: e.date,
        source: 'مصروف',
        description: e.title,
        direction: 'out',
        amount: e.amount,
        actor: e.staffName,
      });
    });

    return items
      .filter((it) => {
        if (dirFilter !== 'all' && it.direction !== dirFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return it.description.toLowerCase().includes(q) || it.source.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [members, revenues, expenses, dirFilter, search]);

  const handleExport = () => {
    exportRowsToExcel(
      'سجل_العمليات_المالية.xlsx',
      'العمليات المالية',
      'السجل الموحد للعمليات المالية',
      ['م', 'التاريخ', 'المصدر', 'البيان', 'الحركة', 'المبلغ (د.ل)', 'الموظف'],
      ledger.map((it, i) => [
        i + 1,
        it.date,
        it.source,
        it.description,
        it.direction === 'in' ? 'وارد (+)' : 'صادر (-)',
        it.amount,
        it.actor,
      ])
    );
  };

  const handlePrint = async () => {
    const assets = await getOfficialAssets();
    const pages = paginateDocumentItems(ledger, {
      singlePageMax: 14,
      firstPageMax: 20,
      middlePageMax: 22,
      lastPageMax: 15,
    });
    const todayStr = new Date().toLocaleDateString('ar-EG');

    const html = pages
      .map((page, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === pages.length - 1;
        const rowsHtml =
          page.items.length > 0
            ? page.items
                .map(
                  (it, i) => `
                  <tr>
                    <td style="text-align:center;">${page.startIndex + i + 1}</td>
                    <td style="white-space:nowrap;">${it.date}</td>
                    <td>${it.source}</td>
                    <td>${it.description}</td>
                    <td style="color:${it.direction === 'in' ? '#166534' : '#dc2626'};font-weight:700;white-space:nowrap;">${it.direction === 'in' ? 'وارد (+)' : 'منصرف (-)'}</td>
                    <td style="font-weight:700;white-space:nowrap;">${it.amount.toLocaleString()} د.ل</td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="6" style="text-align:center;padding:18px;color:#64748b;">لا توجد حركات مالية مطابقة.</td></tr>`;

        return `
          <div class="doc-page">
            <div class="doc-outer"><div class="doc-inner">
              ${isFirst ? '<div class="doc-bismillah">بسم الله الرحمن الرحيم</div>' : ''}
              <div class="doc-header">
                <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">السجل الموحد للعمليات المالية</p></div>
                <div class="doc-emblem"><img src="${assets.logoSrc}" alt="شعار الجمعية" /></div>
                <div class="doc-meta">
                  <div>التاريخ: <strong>${todayStr}</strong></div>
                  <div>عدد الحركات: <strong>${ledger.length}</strong></div>
                  ${pages.length > 1 ? `<div>الصفحة: <strong>${idx + 1} من ${pages.length}</strong></div>` : ''}
                </div>
              </div>
              <div class="doc-title">سجل العمليات المالية</div>
              <table class="doc-table">
                <thead><tr><th style="width:6%;text-align:center;">م</th><th style="width:14%;">التاريخ</th><th style="width:15%;">النوع</th><th style="width:37%;">البيان</th><th style="width:13%;">الاتجاه</th><th style="width:15%;">المبلغ</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
              ${
                isLast
                  ? `<div class="doc-signatures">
                      <div class="doc-sig-box"><span>أمين الصندوق</span><div class="doc-sig-slot"><img src="${assets.treasurerSignatureSrc}" alt="توقيع أمين الصندوق" class="doc-signature-img" /></div><div class="doc-stamp"><img src="${assets.treasurerStampSrc}" alt="ختم أمين الصندوق" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
                      <div class="doc-sig-box"><span>اعتماد إدارة الجمعية</span><div class="doc-sig-slot"></div><div class="doc-stamp"><img src="${assets.adminStampSrc}" alt="ختم إدارة الجمعية" /></div><div class="doc-sig-line">الختم والتوقيع</div></div>
                    </div>`
                  : ''
              }
              <div class="doc-footer"><span>جمعية آل بوعوجة — سجل العمليات المالية</span><span>${pages.length > 1 ? `صفحة ${idx + 1} من ${pages.length}` : 'مستند مالي معتمد'}</span></div>
            </div></div>
          </div>
        `;
      })
      .join('');

    await printOfficialDocument('سجل العمليات المالية', html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpenCheck className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">سجل العمليات المالية</h1>
            <p className="text-sm text-muted-foreground">دفتر القيود الموحد لجميع الاشتراكات والإيرادات والمصروفات</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <FileSpreadsheet className="ml-2 h-4 w-4 text-emerald-600" /> Excel
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="ml-2 h-4 w-4" /> طباعة السجل
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-3 justify-between">
            <div className="relative w-full md:w-80">
              <Input placeholder="بحث في البيان أو المصدر..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
            <Select value={dirFilter} onValueChange={(v) => setDirFilter(v as any)}>
              <SelectTrigger className="w-full md:w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحركات ({ledger.length})</SelectItem>
                <SelectItem value="in">الواردات فقط (+)</SelectItem>
                <SelectItem value="out">المصروفات فقط (-)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">التصنيف</TableHead>
                <TableHead className="text-right">البيان</TableHead>
                <TableHead className="text-right">الحركة</TableHead>
                <TableHead className="text-right">المبلغ</TableHead>
                <TableHead className="text-right">المسؤول</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.length > 0 ? (
                ledger.map((it) => (
                  <TableRow key={it.id}>
                    <TableCell className="font-mono text-xs">{it.date}</TableCell>
                    <TableCell>{it.source}</TableCell>
                    <TableCell className="font-semibold">{it.description}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${it.direction === 'in' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {it.direction === 'in' ? 'وارد (+)' : 'منصرف (-)'}
                      </span>
                    </TableCell>
                    <TableCell className={`font-bold ${it.direction === 'in' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {it.amount.toLocaleString()} د.ل
                    </TableCell>
                    <TableCell>{it.actor}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={6} className="text-center h-28 text-muted-foreground">لا توجد حركات مالية مطابقة.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
