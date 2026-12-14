'use client';

import React, { useState, useMemo, useEffect } from 'react';
import ReactDOMServer from 'react-dom/server';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useFirebase } from '@/firebase';
import {
  LOGO_PATH,
  TREASURER_STAMP_PATH,
  TREASURER_SIGNATURE_PATH,
  formatPaymentDate,
  getOfficialAssets,
  loadBlueStampAsDataUrl,
  loadTransparentSignatureAsDataUrl,
} from '@/lib/report-utils';
import {
  UserCheck,
  Printer,
  Filter,
  Users,
  Calendar,
  FileSpreadsheet,
  Copy,
  CheckCircle2,
  FileDown,
  UserX,
  AlertCircle,
  ShieldAlert,
  Loader2,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

function cleanStatusText(raw: string): string {
  return raw.replace(/[✅⚠️❌]/g, '').trim();
}

function getStatusColor(member: {
  isFullyPaid?: boolean;
  isPartial?: boolean;
  isCanceled?: boolean;
}) {
  if (member.isCanceled) return '#b91c1c';
  if (member.isFullyPaid) return '#15803d';
  if (member.isPartial) return '#b45309';
  return '#b91c1c';
}

const MAX_MEMBERS_PER_PAGE = 20;

const PRINT_PAGE_CSS = `
  @page {
    size: A4 portrait;
    margin: 6mm;
  }
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html, body {
    width: 100%;
    height: auto;
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif;
    direction: rtl;
    overflow: visible;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .print-sheet-page {
    width: 100%;
    background: #ffffff;
    overflow: visible;
    break-after: page;
    page-break-after: always;
  }
  .print-sheet-page:last-child {
    break-after: auto;
    page-break-after: auto;
  }
  .report-sheet {
    padding: 0 !important;
    width: 100% !important;
    overflow: visible !important;
  }
  @media print {
    .no-print, button, nav, aside {
      display: none !important;
    }
    html, body {
      width: 100% !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
    }
    .print-sheet-page {
      width: 100% !important;
      overflow: visible !important;
      break-after: page !important;
      page-break-after: always !important;
    }
    .print-sheet-page:last-child {
      break-after: auto !important;
      page-break-after: auto !important;
    }
    .report-sheet {
      padding: 0 !important;
      margin: 0 !important;
      width: 100% !important;
      overflow: visible !important;
    }
  }
`;

const REPORT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap');
  .report-sheet *, .report-sheet *::before, .report-sheet *::after {
    box-sizing: border-box;
  }
  .report-sheet {
    width: 100%;
    max-width: 100%;
    background: #ffffff;
    color: #0f172a;
    padding: 6px 8px;
    font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif;
    direction: rtl;
    overflow: visible;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .outer-border {
    border: 2px solid #1e3a8a;
    padding: 3px;
    background: #ffffff;
    border-radius: 4px;
    overflow: visible;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .inner-border {
    border: 1.5px solid #64748b;
    border-top: 4px solid #1e3a8a;
    padding: 8px 14px 6px;
    background: #ffffff;
    overflow: visible;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .bismillah-row {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 0 3px;
  }
  .bismillah {
    font-family: 'Amiri', serif;
    font-size: 14px;
    font-weight: 700;
    color: #334155;
    line-height: 1.3;
  }
  .official-header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
    padding-bottom: 6px;
    border-bottom: 1.5px solid #cbd5e1;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .header-right {
    text-align: right;
  }
  .org-name {
    margin: 0;
    font-family: 'Amiri', serif;
    font-size: 21px;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.2;
  }
  .org-sub {
    margin: 2px 0 0;
    font-size: 11px;
    font-weight: 600;
    color: #475569;
  }
  .header-center {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .emblem-wrap {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    border: 2px solid #1e3a8a;
    box-shadow: 0 0 0 3px #f1f5f9;
    padding: 3px;
    background: #ffffff;
    overflow: hidden;
  }
  .emblem-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 50%;
    display: block;
  }
  .header-left {
    text-align: left;
    font-size: 10.5px;
    color: #475569;
    line-height: 1.6;
    font-variant-numeric: tabular-nums;
  }
  .header-left strong {
    color: #0f172a;
    font-weight: 700;
  }
  .title-strip {
    margin: 5px 0;
    padding: 4px 10px;
    text-align: center;
    border-top: 1px solid #cbd5e1;
    border-bottom: 1px solid #cbd5e1;
    background: #f8fafc;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .title-strip h2 {
    margin: 0;
    font-family: 'Amiri', 'Cairo', serif;
    font-size: 16.5px;
    font-weight: 700;
    color: #1e3a8a;
  }
  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 6px;
    background: #f8fafc;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .kpi-cell {
    padding: 3px 8px;
    text-align: center;
    border-left: 1px solid #e2e8f0;
  }
  .kpi-cell:last-child {
    border-left: none;
  }
  .kpi-label {
    font-size: 10px;
    color: #64748b;
    font-weight: 600;
  }
  .kpi-val {
    font-size: 13px;
    font-weight: 800;
    color: #0f172a;
    margin-top: 1px;
    font-variant-numeric: tabular-nums;
  }
  .statement-table {
    width: 100%;
    max-width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    border: 1px solid #cbd5e1;
    table-layout: fixed;
    word-wrap: break-word;
    overflow-wrap: break-word;
    page-break-inside: auto;
    break-inside: auto;
  }
  .statement-table thead {
    display: table-header-group;
  }
  .statement-table th {
    background: #1e3a8a;
    color: #ffffff;
    font-weight: 700;
    padding: 7px 6px;
    text-align: right;
    border-left: 1px solid rgba(255, 255, 255, 0.18);
    font-size: 12.5px;
    white-space: normal;
  }
  .statement-table th:last-child {
    border-left: none;
  }
  .statement-table td {
    padding: 5.5px 7px;
    border-bottom: 1px solid #e2e8f0;
    border-left: 1px solid #e2e8f0;
    text-align: right;
    vertical-align: middle;
    color: #1e293b;
    font-variant-numeric: tabular-nums;
    overflow-wrap: break-word;
    word-break: break-word;
    line-height: 1.35;
  }
  .statement-table td:last-child {
    border-left: none;
  }
  .statement-table tbody tr:nth-child(even) {
    background-color: #f8fafc;
  }
  .statement-table tbody tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .col-center {
    text-align: center !important;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }
  .col-name {
    font-size: 16px;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.35;
  }
  .col-money {
    font-size: 13px;
    font-weight: 800;
    color: #0f172a;
    text-align: center !important;
    white-space: nowrap;
  }
  .col-status {
    font-size: 13px;
    text-align: center !important;
    font-weight: 700;
    white-space: normal;
    line-height: 1.3;
  }
  .col-date {
    text-align: center !important;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 600;
    color: #475569;
  }
  .report-closing {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .summary-bar {
    display: grid;
    grid-template-columns: 53% 14% 33%;
    background: #f1f5f9;
    font-weight: 800;
    color: #0f172a;
    border: 1px solid #cbd5e1;
    border-top: 1.5px solid #1e3a8a;
    border-bottom: 1.5px solid #1e3a8a;
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
  }
  .summary-bar > div {
    padding: 5px 6px;
    text-align: center;
    border-left: 1px solid #e2e8f0;
  }
  .summary-bar > div:last-child {
    border-left: none;
  }
  .signatures {
    margin-top: 6px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    padding: 2px 16px 0;
    align-items: end;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .sig-box {
    text-align: center;
    font-size: 11.5px;
    color: #0f172a;
    font-weight: 700;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
  }
  .sig-title {
    margin-bottom: 2px;
    color: #1e3a8a;
    font-weight: 700;
  }
  .sig-handwriting-slot {
    width: 150px;
    height: 30px;
    margin: 1px auto 2px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .treasurer-sig-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    transform: rotate(-2deg);
    pointer-events: none;
  }
  .blue-stamp-wrap {
    width: 66px;
    height: 66px;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.92;
    pointer-events: none;
  }
  .blue-stamp-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .sig-line {
    margin-top: 3px;
    width: 156px;
    border-top: 1px solid #94a3b8;
    padding-top: 2px;
    font-size: 9.5px;
    color: #64748b;
    font-weight: 600;
  }
  .doc-footer {
    margin-top: 6px;
    padding-top: 4px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9.5px;
    color: #64748b;
    break-inside: avoid;
    page-break-inside: avoid;
  }
`;

interface ReportProps {
  members: any[];
  totalMemberCount: number;
  title: string;
  year: string;
  logoSrc: string;
  stampSrc?: string;
  treasurerStampSrc?: string;
  treasurerSignatureSrc?: string;
  totalAmount: number;
  startIndex?: number;
  compactHeader?: boolean;
  pageLabel?: string;
  showTotalRow?: boolean;
  hideTableWhenEmpty?: boolean;
}

const PrintableReportSheet = ({
  members,
  totalMemberCount,
  title,
  year,
  logoSrc,
  stampSrc,
  treasurerStampSrc,
  treasurerSignatureSrc,
  totalAmount,
  startIndex = 0,
  compactHeader = false,
  pageLabel,
  showTotalRow = true,
  hideTableWhenEmpty = false,
}: ReportProps) => {
  const todayStr = new Date().toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div dir="rtl" className="report-sheet">
      <div className="outer-border">
        <div className="inner-border">
          {!compactHeader && (
            <div className="bismillah-row">
              <div className="bismillah">بسم الله الرحمن الرحيم</div>
            </div>
          )}

          <div className="official-header">
            <div className="header-right">
              <h1 className="org-name">جمعية آل بوعوجة</h1>
              <p className="org-sub">منظومة إدارة الاشتراكات والشؤون المالية</p>
            </div>

            <div className="header-center">
              <div className="emblem-wrap">
                <img src={logoSrc} alt="شعار جمعية آل بوعوجة" className="emblem-img" />
              </div>
            </div>

            <div className="header-left">
              <div>
                السنة المالية: <strong>{year}</strong>
              </div>
              <div>
                تاريخ الإصدار: <strong>{todayStr}</strong>
              </div>
              {pageLabel && (
                <div>
                  الصفحة: <strong>{pageLabel}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="title-strip">
            <h2>{title}</h2>
          </div>

          {!compactHeader && (
            <div className="kpi-strip">
              <div className="kpi-cell">
                <div className="kpi-label">عدد الأعضاء المدرجين</div>
                <div className="kpi-val">{totalMemberCount} عضو</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">إجمالي المبالغ المسددة</div>
                <div className="kpi-val" style={{ color: '#1e3a8a' }}>
                  {totalAmount.toLocaleString()} د.ل
                </div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">السنة المالية</div>
                <div className="kpi-val">{year}</div>
              </div>
            </div>
          )}

          {!(hideTableWhenEmpty && members.length === 0) && (
            <table className="statement-table">
              <thead>
                <tr>
                  <th style={{ width: '6%', textAlign: 'center' }}>م</th>
                  <th style={{ width: '38%' }}>اسم العضو</th>
                  <th style={{ width: '9%', textAlign: 'center' }}>سنة الانضمام</th>
                  <th style={{ width: '14%', textAlign: 'center' }}>إجمالي المدفوع</th>
                  <th style={{ width: '18%', textAlign: 'center' }}>الحالة لعام {year}</th>
                  <th style={{ width: '15%', textAlign: 'center' }}>آخر دفعة</th>
                </tr>
              </thead>
              <tbody>
                {members.length > 0 ? (
                  members.map((m, index) => (
                    <tr key={m.id || `${startIndex}-${index}`}>
                      <td className="col-center">{startIndex + index + 1}</td>
                      <td className="col-name">{m.name}</td>
                      <td className="col-center">{m.year}</td>
                      <td className="col-money">{Number(m.amount || 0).toLocaleString()} د.ل</td>
                      <td className="col-status" style={{ color: getStatusColor(m) }}>
                        {cleanStatusText(m.displayStatus)}
                      </td>
                      <td className="col-date">
                        {formatPaymentDate(m.paymentDate, '---')}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                      لا توجد بيانات مطابقة لهذا التصنيف.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {showTotalRow ? (
            <div className="report-closing">
              {members.length > 0 && (
                <div className="summary-bar">
                  <div>الإجمالي الكلي للأعضاء المدرجين ({totalMemberCount} عضو)</div>
                  <div style={{ color: '#1e3a8a' }}>{totalAmount.toLocaleString()} د.ل</div>
                  <div />
                </div>
              )}

              <div className="signatures">
                <div className="sig-box">
                  <span className="sig-title">أمين الصندوق</span>
                  <div className="sig-handwriting-slot">
                    {treasurerSignatureSrc && (
                      <img src={treasurerSignatureSrc} alt="توقيع أمين الصندوق" className="treasurer-sig-img" />
                    )}
                  </div>
                  <div className="blue-stamp-wrap" style={{ transform: 'rotate(5deg)' }}>
                    {treasurerStampSrc && (
                      <img src={treasurerStampSrc} alt="ختم أمين الصندوق" className="blue-stamp-img" />
                    )}
                  </div>
                  <div className="sig-line">الختم والتوقيع</div>
                </div>
                <div className="sig-box">
                  <span className="sig-title">اعتماد إدارة الجمعية</span>
                  <div className="sig-handwriting-slot" aria-hidden="true" />
                  <div className="blue-stamp-wrap" style={{ transform: 'rotate(-6deg)' }}>
                    {stampSrc && (
                      <img src={stampSrc} alt="ختم جمعية آل بوعوجة" className="blue-stamp-img" />
                    )}
                  </div>
                  <div className="sig-line">الختم والتوقيع</div>
                </div>
              </div>

              <div className="doc-footer">
                <span>جمعية آل بوعوجة — جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
                <span>مستند رسمي مستخرج آلياً من منظومة الجمعية</span>
              </div>
            </div>
          ) : (
            <div className="doc-footer">
              <span>جمعية آل بوعوجة — جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
              <span>مستند رسمي مستخرج آلياً من منظومة الجمعية</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function PaidMembersReportSection() {
  const { members, getMemberStatus, updateMember } = useFirebase();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'all' | 'paid' | 'partial' | 'unpaid' | 'canceled'>('all');
  const [selectedYear, setSelectedYear] = useState<string>(
    Math.max(2025, new Date().getFullYear()).toString()
  );
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [blueStampPreviewSrc, setBlueStampPreviewSrc] = useState<string>(LOGO_PATH);
  const [treasurerStampPreviewSrc, setTreasurerStampPreviewSrc] = useState<string>(TREASURER_STAMP_PATH);
  const [treasurerSignaturePreviewSrc, setTreasurerSignaturePreviewSrc] = useState<string>(TREASURER_SIGNATURE_PATH);

  useEffect(() => {
    let active = true;
    loadBlueStampAsDataUrl(LOGO_PATH, false).then((url) => {
      if (active && url) setBlueStampPreviewSrc(url);
    });
    loadBlueStampAsDataUrl(TREASURER_STAMP_PATH, true).then((url) => {
      if (active && url) setTreasurerStampPreviewSrc(url);
    });
    loadTransparentSignatureAsDataUrl(TREASURER_SIGNATURE_PATH).then((url) => {
      if (active && url) setTreasurerSignaturePreviewSrc(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const years = Array.from({ length: 101 }, (_, i) => (2025 + i).toString());

  const processedMembers = useMemo(() => {
    return members
      .filter((m) => (Number(m.year) || 2025) <= Number(selectedYear))
      .map((member) => {
        const status = getMemberStatus(member.amount, member.year, selectedYear, member.paymentDate, member.isCanceled);
        return {
          ...member,
          displayStatus: status.text,
          isFullyPaid: status.isFullyPaid,
          isPartial: status.text.includes('جزئي'),
          isCanceled: status.isCanceled,
        };
      });
  }, [members, getMemberStatus, selectedYear]);

  const filteredMembers = useMemo(() => {
    if (filter === 'paid') return processedMembers.filter((m) => m.isFullyPaid && !m.isCanceled);
    if (filter === 'unpaid')
      return processedMembers.filter((m) => m.displayStatus.includes('غير مسدد') && !m.isCanceled);
    if (filter === 'partial') return processedMembers.filter((m) => m.isPartial && !m.isCanceled);
    if (filter === 'canceled') return processedMembers.filter((m) => m.isCanceled);
    return processedMembers;
  }, [processedMembers, filter]);

  const totalFilteredAmount = useMemo(
    () => filteredMembers.reduce((sum, m) => sum + (Number(m.amount) || 0), 0),
    [filteredMembers]
  );

  const getReportTitle = () => {
    if (filter === 'paid') return `كشف الأعضاء المسددين بالكامل لعام ${selectedYear}`;
    if (filter === 'unpaid') return `كشف الأعضاء غير المسددين لعام ${selectedYear}`;
    if (filter === 'partial') return `كشف الأعضاء المسددين جزئياً لعام ${selectedYear}`;
    if (filter === 'canceled') return `كشف الاشتراكات الملغية`;
    return `كشف أعضاء جمعية آل بوعوجة لعام ${selectedYear}`;
  };

  const handleToggleCancel = (member: any) => {
    const nextCanceled = !member.isCanceled;
    updateMember({
      id: member.id,
      name: member.name,
      amount: member.amount,
      phone: member.phone,
      year: member.year,
      paymentDate: member.paymentDate,
      isCanceled: nextCanceled,
    });
    toast({
      title: nextCanceled ? 'تم إلغاء الاشتراك' : 'تم إعادة التفعيل',
      description: nextCanceled
        ? `تم وضع اشتراك (${member.name}) ضمن قائمة الملغى يدوياً.`
        : `تمت إزالة حالة الإلغاء عن (${member.name}).`,
    });
  };

  const computeReportPages = (
    items: any[],
    sheetRoot: HTMLElement,
    pageBudgetPx: number,
    frameOverhead = 48
  ): { items: any[]; startIndex: number; isClosingOnly?: boolean }[] => {
    if (items.length === 0) {
      return [{ items: [], startIndex: 0 }];
    }

    const sheetEl = sheetRoot.querySelector('.report-sheet') as HTMLElement | null;
    const bismillahH = sheetEl?.querySelector('.bismillah-row')?.getBoundingClientRect().height || 0;
    const headerH = sheetEl?.querySelector('.official-header')?.getBoundingClientRect().height || 0;
    const titleH = sheetEl?.querySelector('.title-strip')?.getBoundingClientRect().height || 0;
    const kpiH = sheetEl?.querySelector('.kpi-strip')?.getBoundingClientRect().height || 0;
    const theadH = sheetEl?.querySelector('.statement-table thead')?.getBoundingClientRect().height || 0;
    const closingH = sheetEl?.querySelector('.report-closing')?.getBoundingClientRect().height || 0;
    const footerH = sheetEl?.querySelector('.doc-footer')?.getBoundingClientRect().height || 26;
    const measuredRows = Array.from(
      sheetRoot.querySelectorAll('.statement-table tbody tr')
    ) as HTMLElement[];

    const firstPreH = bismillahH + headerH + titleH + kpiH + theadH + 22;
    const contPreH = headerH + titleH + theadH + 16;
    const maxContentH = pageBudgetPx - frameOverhead;
    const rowHeights = measuredRows.map((r) => r.getBoundingClientRect().height);

    const pages: { items: any[]; startIndex: number; isClosingOnly?: boolean }[] = [];
    let cursor = 0;
    let pageIdx = 0;

    while (cursor < items.length) {
      const baseH = (pageIdx === 0 ? firstPreH : contPreH) + footerH + 10;
      let used = baseH;
      let end = cursor;
      while (end < items.length && end - cursor < MAX_MEMBERS_PER_PAGE) {
        const h = rowHeights[end] || 28;
        if (end > cursor && used + h > maxContentH) break;
        used += h;
        end++;
      }
      pages.push({ items: items.slice(cursor, end), startIndex: cursor });
      cursor = end;
      pageIdx++;
    }

    // Verify closing block fits cleanly on the last page; otherwise balance rows onto a final page
    const lastIdx = pages.length - 1;
    const lastBatch = pages[lastIdx];
    const lastBaseH = lastIdx === 0 ? firstPreH : contPreH;
    const lastRowsH = rowHeights
      .slice(lastBatch.startIndex, lastBatch.startIndex + lastBatch.items.length)
      .reduce((a, b) => a + b, 0);

    if (lastBaseH + lastRowsH + closingH > maxContentH) {
      const desiredPull =
        lastBatch.items.length >= 6 ? 3 : lastBatch.items.length >= 4 ? 2 : 1;
      let keepCount = Math.max(0, lastBatch.items.length - desiredPull);
      while (
        keepCount > 0 &&
        lastBaseH +
          rowHeights
            .slice(lastBatch.startIndex, lastBatch.startIndex + keepCount)
            .reduce((a, b) => a + b, 0) +
          footerH +
          10 >
          maxContentH
      ) {
        keepCount--;
      }
      if (keepCount >= 1) {
        pages[lastIdx] = {
          items: lastBatch.items.slice(0, keepCount),
          startIndex: lastBatch.startIndex,
        };
        pages.push({
          items: lastBatch.items.slice(keepCount),
          startIndex: lastBatch.startIndex + keepCount,
        });
      } else {
        pages.push({ items: [], startIndex: items.length, isClosingOnly: true });
      }
    }

    return pages;
  };

  const handlePrintAction = async () => {
    const title = getReportTitle();
    const assets = await getOfficialAssets();

    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    }

    // Measure actual row heights at printable A4 width (~748px for 210mm - 12mm margins at 96dpi)
    const measureContainer = document.createElement('div');
    measureContainer.style.position = 'fixed';
    measureContainer.style.left = '-99999px';
    measureContainer.style.top = '0';
    measureContainer.style.width = '748px';
    measureContainer.style.background = '#ffffff';
    measureContainer.style.zIndex = '-1';

    const measureMarkup = ReactDOMServer.renderToStaticMarkup(
      <PrintableReportSheet
        members={filteredMembers}
        totalMemberCount={filteredMembers.length}
        title={title}
        year={selectedYear}
        logoSrc={assets.logoSrc}
        stampSrc={assets.adminStampSrc}
        treasurerStampSrc={assets.treasurerStampSrc}
        treasurerSignatureSrc={assets.treasurerSignatureSrc}
        totalAmount={totalFilteredAmount}
        startIndex={0}
        compactHeader={false}
        showTotalRow={true}
      />
    );

    measureContainer.innerHTML = `<style>${PRINT_PAGE_CSS}${REPORT_CSS}</style>${measureMarkup}`;
    document.body.appendChild(measureContainer);

    let pages: { items: any[]; startIndex: number; isClosingOnly?: boolean }[] = [
      { items: filteredMembers, startIndex: 0 },
    ];
    try {
      await new Promise((r) => setTimeout(r, 80));
      // A4 height at 96dpi with 6mm top/bottom margins = 285mm = ~1077px; keep safety cushion (1062px)
      pages = computeReportPages(filteredMembers, measureContainer, 1062, 36);
    } finally {
      if (document.body.contains(measureContainer)) {
        document.body.removeChild(measureContainer);
      }
    }

    const bodyMarkup = pages
      .map((page, idx) =>
        ReactDOMServer.renderToStaticMarkup(
          <div className="print-sheet-page">
            <PrintableReportSheet
              members={page.items}
              totalMemberCount={filteredMembers.length}
              title={title}
              year={selectedYear}
              logoSrc={assets.logoSrc}
              stampSrc={assets.adminStampSrc}
              treasurerStampSrc={assets.treasurerStampSrc}
              treasurerSignatureSrc={assets.treasurerSignatureSrc}
              totalAmount={totalFilteredAmount}
              startIndex={page.startIndex}
              compactHeader={idx > 0}
              pageLabel={pages.length > 1 ? `${idx + 1} من ${pages.length}` : undefined}
              showTotalRow={idx === pages.length - 1}
              hideTableWhenEmpty={Boolean(page.isClosingOnly)}
            />
          </div>
        )
      )
      .join('');

    const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>${PRINT_PAGE_CSS}${REPORT_CSS}</style>
</head>
<body>${bodyMarkup}</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-99999px';
    iframe.style.top = '0';
    iframe.style.width = '748px';
    iframe.style.height = 'auto';
    iframe.style.minHeight = '1077px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const pri = iframe.contentWindow;
    if (!pri) {
      document.body.removeChild(iframe);
      return;
    }

    pri.document.open();
    pri.document.write(fullHtml);
    pri.document.close();

    const cleanup = () => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    };

    pri.onafterprint = cleanup;

    const waitImagesAndFonts = async () => {
      const waitReady = (async () => {
        try {
          if (pri.document.fonts && pri.document.fonts.ready) {
            await pri.document.fonts.ready;
          }
          const imgs = Array.from(pri.document.images || []);
          await Promise.all(
            imgs.map(
              (img) =>
                img.complete ||
                new Promise<void>((res) => {
                  img.onload = () => res();
                  img.onerror = () => res();
                })
            )
          );
        } catch {
          // Proceed even if font readiness check fails
        }
      })();

      await Promise.race([waitReady, new Promise((r) => setTimeout(r, 2500))]);

      setTimeout(() => {
        pri.focus();
        pri.print();
        setTimeout(cleanup, 60000);
      }, 200);
    };

    waitImagesAndFonts();
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);

    const title = getReportTitle();
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-99999px';
    container.style.top = '0';
    container.style.width = '794px';
    container.style.background = '#ffffff';
    container.style.zIndex = '-1';

    try {
      const assets = await getOfficialAssets();
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]);
      }

      // 1. Render full sheet once to measure true DOM row heights at 794px width
      const measureMarkup = ReactDOMServer.renderToStaticMarkup(
        <PrintableReportSheet
          members={filteredMembers}
          totalMemberCount={filteredMembers.length}
          title={title}
          year={selectedYear}
          logoSrc={assets.logoSrc}
          stampSrc={assets.adminStampSrc}
          treasurerStampSrc={assets.treasurerStampSrc}
          treasurerSignatureSrc={assets.treasurerSignatureSrc}
          totalAmount={totalFilteredAmount}
          startIndex={0}
          compactHeader={false}
          showTotalRow={true}
        />
      );

      container.innerHTML = `<style>${REPORT_CSS}</style>${measureMarkup}`;
      document.body.appendChild(container);

      const imgs = Array.from(container.querySelectorAll('img'));
      await Promise.race([
        Promise.all(
          imgs.map(
            (img) =>
              img.complete ||
              new Promise<void>((res) => {
                img.onload = () => res();
                img.onerror = () => res();
              })
          )
        ),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
      await new Promise((res) => setTimeout(res, 150));

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const margin = 5;
      const usableW = pdfWidth - margin * 2;
      const usableH = pdfHeight - margin * 2;
      const pageBudgetPx = Math.floor((794 * usableH) / usableW);

      const pages = computeReportPages(filteredMembers, container, pageBudgetPx, 44);

      const pagesMarkup = pages
        .map((page, idx) =>
          ReactDOMServer.renderToStaticMarkup(
            <div className="pdf-page-wrapper" style={{ width: '794px', background: '#ffffff' }}>
              <PrintableReportSheet
                members={page.items}
                totalMemberCount={filteredMembers.length}
                title={title}
                year={selectedYear}
                logoSrc={assets.logoSrc}
                stampSrc={assets.adminStampSrc}
                treasurerStampSrc={assets.treasurerStampSrc}
                treasurerSignatureSrc={assets.treasurerSignatureSrc}
                totalAmount={totalFilteredAmount}
                startIndex={page.startIndex}
                compactHeader={idx > 0}
                pageLabel={pages.length > 1 ? `${idx + 1} من ${pages.length}` : undefined}
                showTotalRow={idx === pages.length - 1}
                hideTableWhenEmpty={Boolean(page.isClosingOnly)}
              />
            </div>
          )
        )
        .join('');

      container.innerHTML = `<style>${REPORT_CSS}</style>${pagesMarkup}`;
      await new Promise((res) => setTimeout(res, 100));

      const pageElements = Array.from(
        container.querySelectorAll('.pdf-page-wrapper')
      ) as HTMLElement[];

      for (let i = 0; i < pageElements.length; i++) {
        if (i > 0) pdf.addPage();
        const canvas = await html2canvas(pageElements[i], {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: 794,
          windowWidth: 794,
        });
        const imgData = canvas.toDataURL('image/png');
        const ratio = Math.min(usableW / canvas.width, usableH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        const offsetX = margin + (usableW - drawW) / 2;
        pdf.addImage(imgData, 'PNG', offsetX, margin, drawW, drawH, undefined, 'FAST');
      }

      pdf.save(`كشف_جمعية_آل_بوعوجة_${selectedYear}.pdf`);
      toast({ title: 'نجاح', description: 'تم تحميل ملف PDF بنجاح.' });
    } catch (error) {
      console.error('PDF export failed:', error);
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'تعذر إنشاء ملف PDF، يمكنك استخدام زر الطباعة بدلاً من ذلك.',
      });
    } finally {
      if (document.body.contains(container)) {
        document.body.removeChild(container);
      }
      setIsExportingPdf(false);
    }
  };

  const handleExportExcel = () => {
    try {
      const title = getReportTitle();
      const todayStr = new Date().toLocaleDateString('ar-EG');

      const sheetData: (string | number)[][] = [
        [`جمعية آل بوعوجة — ${title}`],
        [
          `سنة التقرير: ${selectedYear}`,
          `تاريخ الاستخراج: ${todayStr}`,
          `عدد الأعضاء: ${filteredMembers.length}`,
          `الإجمالي الكلي: ${totalFilteredAmount.toLocaleString()} د.ل`,
        ],
        [],
        ['م', 'اسم العضو', 'سنة الانضمام', 'إجمالي المدفوع (د.ل)', `الحالة لعام ${selectedYear}`, 'تاريخ آخر دفعة'],
        ...filteredMembers.map((m, idx) => [
          idx + 1,
          m.name,
          Number(m.year) || m.year,
          Number(m.amount) || 0,
          cleanStatusText(m.displayStatus),
          formatPaymentDate(m.paymentDate, '---'),
        ]),
        ['', 'الإجمالي', '', totalFilteredAmount, '', ''],
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

      worksheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
      worksheet['!cols'] = [
        { wch: 6 },
        { wch: 32 },
        { wch: 14 },
        { wch: 20 },
        { wch: 28 },
        { wch: 18 },
      ];
      worksheet['!views'] = [{ rightToLeft: true }];

      const workbook = XLSX.utils.book_new();
      workbook.Workbook = { Views: [{ RTL: true }] };
      XLSX.utils.book_append_sheet(workbook, worksheet, `كشف ${selectedYear}`);
      XLSX.writeFile(workbook, `كشف_اشتراكات_آل_بوعوجة_${selectedYear}.xlsx`);

      toast({ title: 'نجاح', description: 'تم تصدير ملف Excel بنجاح' });
    } catch (error) {
      console.error('Excel export failed:', error);
      toast({ variant: 'destructive', title: 'خطأ', description: 'تعذر تصدير ملف Excel.' });
    }
  };

  const handleCopy = () => {
    const headers = ['الاسم', 'سنة الانضمام', 'إجمالي المدفوع', 'الحالة', 'التاريخ'];
    const rows = filteredMembers.map(
      (m) =>
        `${m.name}\t${m.year}\t${m.amount}\t${cleanStatusText(m.displayStatus)}\t${formatPaymentDate(
          m.paymentDate,
          '---'
        )}`
    );
    const text = [headers.join('\t'), ...rows].join('\n');

    navigator.clipboard.writeText(text);
    toast({ title: 'تم النسخ', description: 'تم نسخ بيانات الجدول إلى الحافظة' });
  };

  return (
    <div className={previewOpen ? 'space-y-6 print:hidden' : 'space-y-6'}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-primary shrink-0">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">تقارير وكشوفات الأعضاء</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {getReportTitle()} · {filteredMembers.length} عضو · الإجمالي{' '}
              <span className="tabular-nums font-semibold text-foreground">
                {totalFilteredAmount.toLocaleString()} د.ل
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 h-10 shrink-0">
            <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">سنة التقرير:</span>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[82px] h-8 border-none shadow-none focus:ring-0 px-1 font-semibold tabular-nums">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button variant="outline" size="sm" onClick={handleCopy} className="h-10 whitespace-nowrap shrink-0">
            <Copy className="h-4 w-4 ml-1.5" />
            نسخ
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            className="h-10 whitespace-nowrap shrink-0 text-emerald-700 dark:text-emerald-400"
          >
            <FileSpreadsheet className="h-4 w-4 ml-1.5" />
            Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="h-10 whitespace-nowrap shrink-0"
          >
            {isExportingPdf ? (
              <Loader2 className="h-4 w-4 ml-1.5 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4 ml-1.5" />
            )}
            {isExportingPdf ? 'جاري التجهيز...' : 'PDF'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
            className="h-10 whitespace-nowrap shrink-0"
          >
            <Eye className="h-4 w-4 ml-1.5" />
            معاينة الكشف
          </Button>
          <Button variant="default" size="sm" onClick={handlePrintAction} className="h-10 whitespace-nowrap shrink-0">
            <Printer className="h-4 w-4 ml-1.5" />
            طباعة الكشف
          </Button>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto bg-slate-100 dark:bg-slate-900 p-4 md:p-6 print:static print:translate-x-0 print:translate-y-0 print:max-h-none print:overflow-visible print:w-full print:max-w-none print:p-0 print:bg-white print:border-0 print:shadow-none">
          <DialogHeader className="pb-3 border-b border-slate-200 dark:border-slate-800 pl-8 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <DialogTitle className="text-right font-bold text-lg">معاينة الكشف الرسمي للطباعة</DialogTitle>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="outline" onClick={handleExportPdf} disabled={isExportingPdf}>
                  {isExportingPdf ? <Loader2 className="h-4 w-4 ml-1 animate-spin" /> : <FileDown className="h-4 w-4 ml-1" />}
                  تحميل PDF
                </Button>
                <Button size="sm" onClick={handlePrintAction}>
                  <Printer className="h-4 w-4 ml-1" />
                  طباعة الآن
                </Button>
              </div>
            </div>
          </DialogHeader>
          <div className="max-w-[794px] mx-auto w-full space-y-5 mt-2 print:space-y-0 print:max-w-none print:mt-0 print:overflow-visible">
            <style dangerouslySetInnerHTML={{ __html: REPORT_CSS }} />
            {(() => {
              const total = filteredMembers.length;
              const previewChunks =
                total === 0
                  ? [{ items: [] as any[], startIndex: 0 }]
                  : Array.from(
                      { length: Math.ceil(total / MAX_MEMBERS_PER_PAGE) },
                      (_, i) => ({
                        items: filteredMembers.slice(
                          i * MAX_MEMBERS_PER_PAGE,
                          (i + 1) * MAX_MEMBERS_PER_PAGE
                        ),
                        startIndex: i * MAX_MEMBERS_PER_PAGE,
                      })
                    );
              return previewChunks.map((chunk, idx) => (
                <div
                  key={`preview-page-${idx}`}
                  className="print-sheet-page bg-white shadow-lg rounded-sm overflow-hidden border border-slate-200 print:shadow-none print:border-0 print:rounded-none print:overflow-visible"
                >
                  <PrintableReportSheet
                    members={chunk.items}
                    totalMemberCount={total}
                    title={getReportTitle()}
                    year={selectedYear}
                    logoSrc={LOGO_PATH}
                    stampSrc={blueStampPreviewSrc}
                    treasurerStampSrc={treasurerStampPreviewSrc}
                    treasurerSignatureSrc={treasurerSignaturePreviewSrc}
                    totalAmount={totalFilteredAmount}
                    startIndex={chunk.startIndex}
                    compactHeader={idx > 0}
                    pageLabel={
                      previewChunks.length > 1 ? `${idx + 1} من ${previewChunks.length}` : undefined
                    }
                    showTotalRow={idx === previewChunks.length - 1}
                  />
                </div>
              ));
            })()}
          </div>
        </DialogContent>
      </Dialog>

      <Card className="border border-border">
        <CardHeader className="pb-4 border-b border-border/60">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              فرز الكشف لعام {selectedYear}
            </CardTitle>
            <Tabs value={filter} onValueChange={(v) => setFilter(v as any)} className="w-full xl:w-auto">
              <TabsList className="grid w-full grid-cols-5 h-auto p-1">
                <TabsTrigger value="all" className="flex items-center justify-center gap-1.5 text-xs py-2 whitespace-nowrap">
                  <Users className="h-3.5 w-3.5 shrink-0" />
                  <span>الكل ({processedMembers.length})</span>
                </TabsTrigger>
                <TabsTrigger value="paid" className="flex items-center justify-center gap-1.5 text-xs py-2 whitespace-nowrap">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>المسددين</span>
                </TabsTrigger>
                <TabsTrigger value="partial" className="flex items-center justify-center gap-1.5 text-xs py-2 whitespace-nowrap">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>جزئي</span>
                </TabsTrigger>
                <TabsTrigger value="unpaid" className="flex items-center justify-center gap-1.5 text-xs py-2 whitespace-nowrap">
                  <UserX className="h-3.5 w-3.5 shrink-0" />
                  <span>متعثر</span>
                </TabsTrigger>
                <TabsTrigger
                  value="canceled"
                  className="flex items-center justify-center gap-1.5 text-xs py-2 whitespace-nowrap data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground"
                >
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  <span>ملغى</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40 font-bold">
                  <TableHead className="text-center w-14 py-3.5">م</TableHead>
                  <TableHead className="text-right">اسم العضو</TableHead>
                  <TableHead className="text-center">سنة الانضمام</TableHead>
                  <TableHead className="text-center">إجمالي المدفوع</TableHead>
                  <TableHead className="text-center">الحالة في {selectedYear}</TableHead>
                  <TableHead className="text-center">تاريخ آخر دفعة</TableHead>
                  <TableHead className="text-center">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length > 0 ? (
                  filteredMembers.map((m, index) => (
                    <TableRow
                      key={m.id}
                      className={`hover:bg-muted/20 transition-colors ${m.isCanceled ? 'bg-destructive/5' : ''}`}
                    >
                      <TableCell className="text-center tabular-nums text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-semibold">{m.name}</TableCell>
                      <TableCell className="text-center tabular-nums">{m.year}</TableCell>
                      <TableCell className="text-center font-semibold tabular-nums">
                        {Number(m.amount || 0).toLocaleString()} د.ل
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`text-xs font-bold ${
                            m.isFullyPaid && !m.isCanceled
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : m.isPartial && !m.isCanceled
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-destructive'
                          }`}
                        >
                          {cleanStatusText(m.displayStatus)}
                        </span>
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground text-xs tabular-nums">
                        {formatPaymentDate(m.paymentDate, 'غير مسجل')}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant={m.isCanceled ? 'outline' : 'destructive'}
                          size="sm"
                          onClick={() => handleToggleCancel(m)}
                          className="h-8 text-xs whitespace-nowrap"
                        >
                          {m.isCanceled ? 'إعادة تفعيل' : 'إلغاء يدوي'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-32 text-muted-foreground">
                      {filter === 'paid'
                        ? 'لا يوجد أعضاء مسددين بالكامل لهذا العام.'
                        : filter === 'unpaid'
                        ? 'لا يوجد أعضاء متعثرون تماماً في السداد لهذا العام.'
                        : filter === 'partial'
                        ? 'لا يوجد أعضاء لديهم سداد جزئي لهذا العام.'
                        : filter === 'canceled'
                        ? 'لا توجد اشتراكات ملغية حالياً.'
                        : 'لا يوجد أعضاء مسجلون حتى هذا العام.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
