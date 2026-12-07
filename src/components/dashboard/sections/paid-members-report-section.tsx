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

const PRINT_PAGE_CSS = `
  @page {
    size: A4 portrait;
    margin: 9mm;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif;
    direction: rtl;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
`;

const REPORT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap');
  .report-sheet * {
    box-sizing: border-box;
  }
  .report-sheet {
    width: 100%;
    background: #ffffff;
    color: #0f172a;
    padding: 12px 14px;
    font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif;
    direction: rtl;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .outer-border {
    border: 1.5px solid #1e3a8a;
    padding: 4px;
    background: #ffffff;
    border-radius: 4px;
  }
  .inner-border {
    border: 1px solid #cbd5e1;
    border-top: 4px solid #1e3a8a;
    padding: 16px 20px 14px;
    background: #ffffff;
  }
  .bismillah-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    margin-bottom: 10px;
  }
  .bismillah-line {
    width: 54px;
    height: 1px;
    background: #cbd5e1;
  }
  .bismillah {
    font-family: 'Amiri', serif;
    font-size: 16px;
    font-weight: 700;
    color: #334155;
    line-height: 1;
  }
  .official-header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 16px;
    padding-bottom: 14px;
    border-bottom: 1.5px solid #cbd5e1;
  }
  .header-right {
    text-align: right;
  }
  .org-name {
    margin: 0;
    font-family: 'Amiri', serif;
    font-size: 25px;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.25;
  }
  .org-sub {
    margin: 3px 0 0;
    font-size: 12px;
    font-weight: 600;
    color: #475569;
  }
  .header-center {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .emblem-wrap {
    width: 78px;
    height: 78px;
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
    font-size: 11.5px;
    color: #475569;
    line-height: 1.8;
    font-variant-numeric: tabular-nums;
  }
  .header-left strong {
    color: #0f172a;
    font-weight: 700;
  }
  .title-strip {
    margin: 14px 0 12px;
    padding: 9px 14px;
    text-align: center;
    border-top: 1px solid #cbd5e1;
    border-bottom: 1px solid #cbd5e1;
    background: #f8fafc;
  }
  .title-strip h2 {
    margin: 0;
    font-family: 'Amiri', 'Cairo', serif;
    font-size: 20px;
    font-weight: 700;
    color: #1e3a8a;
  }
  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 14px;
    background: #f8fafc;
  }
  .kpi-cell {
    padding: 8px 12px;
    text-align: center;
    border-left: 1px solid #e2e8f0;
  }
  .kpi-cell:last-child {
    border-left: none;
  }
  .kpi-label {
    font-size: 10.5px;
    color: #64748b;
    font-weight: 600;
  }
  .kpi-val {
    font-size: 15px;
    font-weight: 800;
    color: #0f172a;
    margin-top: 2px;
    font-variant-numeric: tabular-nums;
  }
  .statement-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
    border: 1px solid #cbd5e1;
  }
  .statement-table thead {
    display: table-header-group;
  }
  .statement-table th {
    background: #1e3a8a;
    color: #ffffff;
    font-weight: 700;
    padding: 9px 8px;
    text-align: right;
    border-left: 1px solid rgba(255, 255, 255, 0.18);
    font-size: 11.5px;
    white-space: nowrap;
  }
  .statement-table th:last-child {
    border-left: none;
  }
  .statement-table td {
    padding: 7.5px 8px;
    border-bottom: 1px solid #e2e8f0;
    border-left: 1px solid #e2e8f0;
    text-align: right;
    vertical-align: middle;
    color: #1e293b;
    font-variant-numeric: tabular-nums;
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
  }
  .col-name {
    font-weight: 700;
    color: #0f172a;
  }
  .col-money {
    font-weight: 700;
    color: #0f172a;
    text-align: center !important;
    white-space: nowrap;
  }
  .col-status {
    text-align: center !important;
    font-weight: 700;
    white-space: nowrap;
  }
  .col-date {
    text-align: center !important;
    white-space: nowrap;
    font-size: 11px;
    color: #475569;
  }
  .summary-row td {
    background: #f1f5f9 !important;
    font-weight: 800;
    color: #0f172a;
    border-top: 1.5px solid #1e3a8a;
    border-bottom: 1.5px solid #1e3a8a;
    padding: 9px 8px;
  }
  .signatures {
    margin-top: 18px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 20px;
    padding: 8px 4px 2px;
    align-items: stretch;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .stamp-card {
    border: 2px solid #1641b8;
    border-radius: 7px;
    padding: 3px;
    background: rgba(239, 246, 255, 0.28);
    transform: rotate(-1deg);
  }
  .stamp-card.is-admin {
    transform: rotate(1deg);
  }
  .stamp-inner {
    border: 1px solid rgba(22, 65, 184, 0.55);
    border-radius: 4px;
    padding: 6px 10px;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .stamp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-bottom: 4px;
    border-bottom: 1px dashed rgba(22, 65, 184, 0.45);
    font-size: 11.5px;
    font-weight: 800;
    color: #1641b8;
  }
  .stamp-org {
    font-size: 9.5px;
    font-weight: 700;
    opacity: 0.85;
  }
  .stamp-body {
    display: flex;
    align-items: center;
    justify-content: space-around;
    gap: 8px;
    padding: 6px 2px;
    min-height: 82px;
  }
  .blue-stamp-wrap {
    width: 76px;
    height: 76px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.94;
    pointer-events: none;
  }
  .blue-stamp-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .sig-handwriting-slot {
    flex: 1;
    min-width: 0;
    max-width: 165px;
    height: 58px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
  }
  .treasurer-sig-img {
    width: 100%;
    height: 44px;
    object-fit: contain;
    display: block;
    transform: rotate(-2deg);
    pointer-events: none;
  }
  .sig-caption {
    font-size: 9px;
    font-weight: 700;
    color: #1641b8;
    opacity: 0.85;
    border-top: 1px dotted rgba(22, 65, 184, 0.5);
    padding-top: 2px;
    width: 90%;
    text-align: center;
  }
  .stamp-foot {
    border-top: 1px dashed rgba(22, 65, 184, 0.35);
    padding-top: 3px;
    text-align: center;
    font-size: 9.5px;
    font-weight: 700;
    color: #1641b8;
  }
  .doc-footer {
    margin-top: 14px;
    padding-top: 8px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10px;
    color: #64748b;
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
              <span className="bismillah-line" />
              <div className="bismillah">بسم الله الرحمن الرحيم</div>
              <span className="bismillah-line" />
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

          <table className="statement-table">
            <thead>
              <tr>
                <th style={{ width: '6%', textAlign: 'center' }}>م</th>
                <th style={{ width: '34%' }}>اسم العضو</th>
                <th style={{ width: '12%', textAlign: 'center' }}>سنة الانضمام</th>
                <th style={{ width: '16%', textAlign: 'center' }}>إجمالي المدفوع</th>
                <th style={{ width: '17%', textAlign: 'center' }}>الحالة لعام {year}</th>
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
                      {m.paymentDate ? new Date(m.paymentDate).toLocaleDateString('ar-EG') : '---'}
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
              {showTotalRow && members.length > 0 && (
                <tr className="summary-row">
                  <td colSpan={3} className="col-center">
                    الإجمالي الكلي للأعضاء المدرجين ({totalMemberCount} عضو)
                  </td>
                  <td className="col-money" style={{ color: '#1e3a8a' }}>
                    {totalAmount.toLocaleString()} د.ل
                  </td>
                  <td colSpan={2} />
                </tr>
              )}
            </tbody>
          </table>

          {showTotalRow && (
            <div className="signatures">
              <div className="stamp-card">
                <div className="stamp-inner">
                  <div className="stamp-head">
                    <span>أمين الصندوق</span>
                    <span className="stamp-org">جمعية آل بوعوجة</span>
                  </div>
                  <div className="stamp-body">
                    <div className="blue-stamp-wrap" style={{ transform: 'rotate(4deg)' }}>
                      {treasurerStampSrc && (
                        <img src={treasurerStampSrc} alt="ختم أمين الصندوق" className="blue-stamp-img" />
                      )}
                    </div>
                    <div className="sig-handwriting-slot">
                      {treasurerSignatureSrc && (
                        <img src={treasurerSignatureSrc} alt="توقيع أمين الصندوق" className="treasurer-sig-img" />
                      )}
                      <span className="sig-caption">توقيع أمين الصندوق</span>
                    </div>
                  </div>
                  <div className="stamp-foot">الختم والتوقيع الرسمي</div>
                </div>
              </div>

              <div className="stamp-card is-admin">
                <div className="stamp-inner">
                  <div className="stamp-head">
                    <span>اعتماد إدارة الجمعية</span>
                    <span className="stamp-org">جمعية آل بوعوجة</span>
                  </div>
                  <div className="stamp-body">
                    <div className="blue-stamp-wrap" style={{ transform: 'rotate(-5deg)' }}>
                      {stampSrc && (
                        <img src={stampSrc} alt="ختم جمعية آل بوعوجة" className="blue-stamp-img" />
                      )}
                    </div>
                    <div className="sig-handwriting-slot">
                      <span className="sig-caption" style={{ marginTop: '28px' }}>يعتمد / الختم الرسمي</span>
                    </div>
                  </div>
                  <div className="stamp-foot">الختم والاعتماد الإداري</div>
                </div>
              </div>
            </div>
          )}

          <div className="doc-footer">
            <span>جمعية آل بوعوجة — جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
            <span>مستند رسمي مستخرج آلياً من منظومة الجمعية</span>
          </div>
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

  const handlePrintAction = async () => {
    const title = getReportTitle();
    const assets = await getOfficialAssets();

    const bodyMarkup = ReactDOMServer.renderToStaticMarkup(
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
      />
    );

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
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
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
      setTimeout(() => {
        pri.focus();
        pri.print();
        setTimeout(cleanup, 60000);
      }, 300);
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
        await document.fonts.ready;
      }

      const FIRST_PAGE_ROWS = 14;
      const NEXT_PAGE_ROWS = 21;
      const pages: { items: any[]; startIndex: number }[] = [];

      if (filteredMembers.length === 0) {
        pages.push({ items: [], startIndex: 0 });
      } else {
        pages.push({
          items: filteredMembers.slice(0, FIRST_PAGE_ROWS),
          startIndex: 0,
        });
        let cursor = FIRST_PAGE_ROWS;
        while (cursor < filteredMembers.length) {
          pages.push({
            items: filteredMembers.slice(cursor, cursor + NEXT_PAGE_ROWS),
            startIndex: cursor,
          });
          cursor += NEXT_PAGE_ROWS;
        }
      }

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
                pageLabel={`${idx + 1} من ${pages.length}`}
                showTotalRow={idx === pages.length - 1}
              />
            </div>
          )
        )
        .join('');

      container.innerHTML = `<style>${REPORT_CSS}</style>${pagesMarkup}`;
      document.body.appendChild(container);

      const imgs = Array.from(container.querySelectorAll('img'));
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
      await new Promise((res) => setTimeout(res, 150));

      const pageElements = Array.from(
        container.querySelectorAll('.pdf-page-wrapper')
      ) as HTMLElement[];

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      for (let i = 0; i < pageElements.length; i++) {
        if (i > 0) pdf.addPage();
        const canvas = await html2canvas(pageElements[i], {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
        });
        const imgData = canvas.toDataURL('image/png');
        const imgHeight = (canvas.height * pdfWidth) / canvas.width;
        const drawHeight = Math.min(imgHeight, pdfHeight);
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, drawHeight, undefined, 'FAST');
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
          m.paymentDate ? new Date(m.paymentDate).toLocaleDateString('ar-EG') : '---',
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
        `${m.name}\t${m.year}\t${m.amount}\t${cleanStatusText(m.displayStatus)}\t${
          m.paymentDate ? new Date(m.paymentDate).toLocaleDateString('ar-EG') : '---'
        }`
    );
    const text = [headers.join('\t'), ...rows].join('\n');

    navigator.clipboard.writeText(text);
    toast({ title: 'تم النسخ', description: 'تم نسخ بيانات الجدول إلى الحافظة' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
        <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto bg-slate-100 dark:bg-slate-900 p-4 md:p-6">
          <DialogHeader className="pb-3 border-b border-slate-200 dark:border-slate-800 pl-8">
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
          <div className="max-w-[794px] mx-auto w-full bg-white shadow-lg rounded-sm overflow-hidden border border-slate-200 mt-2">
            <style dangerouslySetInnerHTML={{ __html: REPORT_CSS }} />
            <PrintableReportSheet
              members={filteredMembers}
              totalMemberCount={filteredMembers.length}
              title={getReportTitle()}
              year={selectedYear}
              logoSrc={LOGO_PATH}
              stampSrc={blueStampPreviewSrc}
              treasurerStampSrc={treasurerStampPreviewSrc}
              treasurerSignatureSrc={treasurerSignaturePreviewSrc}
              totalAmount={totalFilteredAmount}
            />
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
                        {m.paymentDate ? new Date(m.paymentDate).toLocaleDateString('ar-EG') : 'غير مسجل'}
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
