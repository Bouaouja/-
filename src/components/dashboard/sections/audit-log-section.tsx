'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFirebase } from '@/firebase';
import { exportRowsToExcel, getOfficialAssets, paginateDocumentItems, printOfficialDocument } from '@/lib/report-utils';
import { History, Search, FileSpreadsheet, Printer } from 'lucide-react';

export default function AuditLogSection() {
  const { logs, staff } = useFirebase();
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');

  const uniqueUsers = useMemo(() => {
    const names = new Set<string>();
    logs.forEach((l) => l.userName && names.add(l.userName));
    staff.forEach((s) => s.name && names.add(s.name));
    return Array.from(names);
  }, [logs, staff]);

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (userFilter !== 'all' && l.userName !== userFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          l.type.toLowerCase().includes(q) ||
          (l.userName || '').toLowerCase().includes(q) ||
          (l.amount || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, userFilter, search]);

  const handleExport = () => {
    exportRowsToExcel(
      'سجل_مراقبة_العمليات.xlsx',
      'سجل المراقبة',
      'سجل مراقبة جميع العمليات والتعديلات',
      ['م', 'الوقت / التاريخ', 'العملية والتفاصيل', 'الموظف المسؤول', 'القيمة'],
      filtered.map((l, i) => [
        i + 1,
        l.createdAt?.seconds ? new Date(l.createdAt.seconds * 1000).toLocaleString('ar-EG') : l.time,
        l.type,
        l.userName,
        l.amount || '---',
      ])
    );
  };

  const handlePrint = async () => {
    const assets = await getOfficialAssets();
    const pages = paginateDocumentItems(filtered, {
      singlePageMax: 16,
      firstPageMax: 19,
      middlePageMax: 22,
      lastPageMax: 18,
    });
    const todayStr = new Date().toLocaleDateString('ar-EG');

    const html = pages
      .map((page, idx) => {
        const isFirst = idx === 0;
        const rowsHtml =
          page.items.length > 0
            ? page.items
                .map(
                  (l, i) => `
                  <tr>
                    <td style="text-align:center;">${page.startIndex + i + 1}</td>
                    <td style="white-space:nowrap;">${l.createdAt?.seconds ? new Date(l.createdAt.seconds * 1000).toLocaleString('ar-EG') : l.time}</td>
                    <td>${l.type}</td>
                    <td>${l.userName}</td>
                    <td style="white-space:nowrap;">${l.amount || '---'}</td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="5" style="text-align:center;padding:18px;color:#64748b;">لا توجد سجلات عمليات مطابقة.</td></tr>`;

        return `
          <div class="doc-page">
            <div class="doc-outer"><div class="doc-inner">
              ${isFirst ? '<div class="doc-bismillah">بسم الله الرحمن الرحيم</div>' : ''}
              <div class="doc-header">
                <div><h1 class="doc-org">جمعية آل بوعوجة</h1><p class="doc-sub">الرقابة الإدارية وتدقيق العمليات</p></div>
                <div class="doc-emblem"><img src="${assets.logoSrc}" alt="شعار الجمعية" /></div>
                <div class="doc-meta">
                  <div>التاريخ: <strong>${todayStr}</strong></div>
                  <div>عدد السجلات: <strong>${filtered.length}</strong></div>
                  ${pages.length > 1 ? `<div>الصفحة: <strong>${idx + 1} من ${pages.length}</strong></div>` : ''}
                </div>
              </div>
              <div class="doc-title">سجل مراقبة جميع العمليات والتعديلات</div>
              <table class="doc-table">
                <thead><tr><th style="width:6%;text-align:center;">م</th><th style="width:24%;">التاريخ والوقت</th><th style="width:38%;">تفاصيل العملية</th><th style="width:18%;">الموظف</th><th style="width:14%;">المبلغ</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
              <div class="doc-footer"><span>جمعية آل بوعوجة — سجل مراقبة العمليات</span><span>${pages.length > 1 ? `صفحة ${idx + 1} من ${pages.length}` : 'مستند رسمي معتمد'}</span></div>
            </div></div>
          </div>
        `;
      })
      .join('');

    await printOfficialDocument('سجل مراقبة العمليات', html);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <History className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">سجل مراقبة جميع العمليات والتعديلات</h1>
            <p className="text-sm text-muted-foreground">تتبع فوري وموثق لكل تعديل أو إضافة أو حذف أو عملية مالية في المنظومة</p>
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
              <Input placeholder="بحث بنوع العملية أو اسم العضو..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="تصفية حسب الموظف" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الموظفين ({logs.length})</SelectItem>
                {uniqueUsers.map((u) => (
                  <SelectItem key={u} value={u}>{u}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">م</TableHead>
                <TableHead className="text-right">التاريخ والوقت</TableHead>
                <TableHead className="text-right">العملية والتعديل</TableHead>
                <TableHead className="text-right">الموظف</TableHead>
                <TableHead className="text-right">القيمة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length > 0 ? (
                filtered.map((l, idx) => (
                  <TableRow key={l.id}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {l.createdAt?.seconds ? new Date(l.createdAt.seconds * 1000).toLocaleString('ar-EG') : l.time}
                    </TableCell>
                    <TableCell className="font-semibold">{l.type}</TableCell>
                    <TableCell>{l.userName}</TableCell>
                    <TableCell className="font-bold text-primary">{l.amount || '---'}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow><TableCell colSpan={5} className="text-center h-28 text-muted-foreground">لا توجد سجلات عمليات مطابقة.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
