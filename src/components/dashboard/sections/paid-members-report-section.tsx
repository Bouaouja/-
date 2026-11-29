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

const LOGO_PATH = '/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg';
const TREASURER_STAMP_PATH = '/assets/aistudio/IMG_20261128_201054_07eefd24.jpg';

async function loadImageAsDataUrl(path: string): Promise<string> {
  const fallbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
  try {
    const res = await fetch(fallbackUrl);
    if (!res.ok) return fallbackUrl;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string) || fallbackUrl);
      reader.onerror = () => resolve(fallbackUrl);
      reader.readAsDataURL(blob);
    });
  } catch {
    return fallbackUrl;
  }
}

async function loadBlueStampAsDataUrl(pathOrDataUrl: string, cropToDarkBounds = false): Promise<string> {
  const src = pathOrDataUrl.startsWith('data:')
    ? pathOrDataUrl
    : await loadImageAsDataUrl(pathOrDataUrl);
  if (typeof window === 'undefined') return src;
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 400;
        const h = img.naturalHeight || img.height || 400;
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = w;
        tempCanvas.height = h;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) {
          resolve(src);
          return;
        }
        tempCtx.drawImage(img, 0, 0);
        const fullData = tempCtx.getImageData(0, 0, w, h);
        const pixels = fullData.data;

        let minX = 0;
        let minY = 0;
        let maxX = w - 1;
        let maxY = h - 1;

        if (cropToDarkBounds) {
          minX = w;
          minY = h;
          maxX = 0;
          maxY = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              const lum = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
              if (lum < 95) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX <= minX || maxY <= minY) {
            minX = 0;
            minY = 0;
            maxX = w - 1;
            maxY = h - 1;
          } else {
            const pad = 4;
            minX = Math.max(0, minX - pad);
            minY = Math.max(0, minY - pad);
            maxX = Math.min(w - 1, maxX + pad);
            maxY = Math.min(h - 1, maxY + pad);
          }
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;
        const outSize = Math.max(cropW, cropH);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outSize;
        outCanvas.height = outSize;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(src);
          return;
        }
        const offsetX = Math.floor((outSize - cropW) / 2);
        const offsetY = Math.floor((outSize - cropH) / 2);
        outCtx.drawImage(tempCanvas, minX, minY, cropW, cropH, offsetX, offsetY, cropW, cropH);

        const outData = outCtx.getImageData(0, 0, outSize, outSize);
        const data = outData.data;
        const center = outSize / 2;
        const radius = outSize / 2;
        const lumCutoff = cropToDarkBounds ? 145 : 210;

        for (let y = 0; y < outSize; y++) {
          for (let x = 0; x < outSize; x++) {
            const i = (y * outSize + x) * 4;
            const dx = x - center;
            const dy = y - center;
            if (cropToDarkBounds && dx * dx + dy * dy > radius * radius) {
              data[i + 3] = 0;
              continue;
            }
            const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            if (luminance > lumCutoff) {
              data[i + 3] = 0;
            } else {
              const inkStrength = Math.min(
                255,
                Math.round(((lumCutoff + 10 - luminance) / (lumCutoff + 10)) * 255 * 1.2)
              );
              data[i] = 22;
              data[i + 1] = 65;
              data[i + 2] = 184;
              data[i + 3] = inkStrength;
            }
          }
        }
        outCtx.putImageData(outData, 0, 0);
        resolve(outCanvas.toDataURL('image/png'));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

function cleanStatusText(raw: string): string {
  return raw.replace(/[✅⚠️❌]/g, '').trim();
}

function getStatusAppearance(member: {
  isFullyPaid?: boolean;
  isPartial?: boolean;
  isCanceled?: boolean;
}) {
  if (member.isCanceled) {
    return { dotColor: '#dc2626', textColor: '#991b1b', bgColor: '#fef2f2', borderColor: '#fecaca' };
  }
  if (member.isFullyPaid) {
    return { dotColor: '#16a34a', textColor: '#166534', bgColor: '#f0fdf4', borderColor: '#bbf7d0' };
  }
  if (member.isPartial) {
    return { dotColor: '#d97706', textColor: '#92400e', bgColor: '#fffbeb', borderColor: '#fde68a' };
  }
  return { dotColor: '#dc2626', textColor: '#991b1b', bgColor: '#fef2f2', borderColor: '#fecaca' };
}

const PRINT_PAGE_CSS = `
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #111827;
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
    color: #111827;
    padding: 14px 16px;
    font-family: 'Cairo', 'Amiri', Tahoma, Arial, sans-serif;
    direction: rtl;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .outer-border {
    border: 1.5px solid #1f2937;
    padding: 4px;
    background: #ffffff;
  }
  .inner-border {
    border: 0.75px solid #9ca3af;
    padding: 18px 22px;
    background: #ffffff;
  }
  .bismillah {
    text-align: center;
    font-family: 'Amiri', serif;
    font-size: 16px;
    font-weight: 700;
    color: #374151;
    margin-bottom: 10px;
  }
  .official-header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 16px;
    padding-bottom: 14px;
    border-bottom: 2px solid #111827;
  }
  .header-right {
    text-align: right;
  }
  .org-name {
    margin: 0;
    font-family: 'Amiri', serif;
    font-size: 25px;
    font-weight: 700;
    color: #111827;
    line-height: 1.25;
  }
  .org-sub {
    margin: 3px 0 0;
    font-size: 12px;
    font-weight: 600;
    color: #4b5563;
  }
  .header-center {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .emblem-wrap {
    width: 82px;
    height: 82px;
    border-radius: 50%;
    border: 1.5px solid #111827;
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
    color: #374151;
    line-height: 1.75;
  }
  .header-left strong {
    color: #111827;
    font-weight: 700;
  }
  .title-strip {
    margin: 14px 0 12px;
    padding: 8px 12px;
    text-align: center;
    border-top: 1px solid #d1d5db;
    border-bottom: 1px solid #d1d5db;
    background: #f9fafb;
  }
  .title-strip h2 {
    margin: 0;
    font-family: 'Amiri', 'Cairo', serif;
    font-size: 20px;
    font-weight: 700;
    color: #111827;
  }
  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border: 1px solid #d1d5db;
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 14px;
    background: #ffffff;
  }
  .kpi-cell {
    padding: 8px 12px;
    text-align: center;
    border-left: 1px solid #e5e7eb;
  }
  .kpi-cell:last-child {
    border-left: none;
  }
  .kpi-label {
    font-size: 11px;
    color: #6b7280;
    font-weight: 600;
  }
  .kpi-val {
    font-size: 14.5px;
    font-weight: 800;
    color: #111827;
    margin-top: 2px;
  }
  .statement-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .statement-table thead {
    display: table-header-group;
  }
  .statement-table th {
    background: #f3f4f6;
    color: #111827;
    font-weight: 800;
    padding: 9px 8px;
    text-align: right;
    border-top: 1.5px solid #111827;
    border-bottom: 1.5px solid #111827;
    border-left: 1px solid #d1d5db;
    border-right: 1px solid #d1d5db;
    font-size: 12px;
  }
  .statement-table td {
    padding: 7.5px 8px;
    border: 1px solid #e5e7eb;
    text-align: right;
    vertical-align: middle;
    color: #1f2937;
  }
  .statement-table tbody tr:nth-child(even) {
    background-color: #f9fafb;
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
    color: #111827;
  }
  .col-money {
    font-weight: 700;
    color: #111827;
    white-space: nowrap;
  }
  .status-tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
  }
  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
  }
  .summary-row td {
    background: #f3f4f6 !important;
    font-weight: 800;
    color: #111827;
    border-top: 1.5px solid #111827;
    border-bottom: 1.5px solid #111827;
    padding: 9px 8px;
  }
  .signatures {
    margin-top: 20px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding: 8px 16px 4px;
    align-items: end;
  }
  .sig-box {
    text-align: center;
    font-size: 12px;
    color: #374151;
    font-weight: 700;
    position: relative;
    min-height: 118px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
  }
  .blue-stamp-wrap {
    width: 96px;
    height: 96px;
    margin: 4px auto -14px;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-7deg);
    opacity: 0.9;
    pointer-events: none;
  }
  .blue-stamp-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .sig-line {
    margin: 18px auto 0;
    width: 165px;
    border-top: 1px dashed #9ca3af;
    padding-top: 4px;
    font-size: 10.5px;
    color: #6b7280;
    font-weight: 600;
    position: relative;
    z-index: 1;
  }
  .doc-footer {
    margin-top: 14px;
    padding-top: 8px;
    border-top: 1px solid #e5e7eb;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10.5px;
    color: #6b7280;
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
          {!compactHeader && <div className="bismillah">بسم الله الرحمن الرحيم</div>}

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
                تاريخ الكشف: <strong>{todayStr}</strong>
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
                <div className="kpi-label">عدد الأعضاء بالكشف</div>
                <div className="kpi-val">{totalMemberCount} عضو</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">إجمالي المبالغ المسددة</div>
                <div className="kpi-val">{totalAmount.toLocaleString()} د.ل</div>
              </div>
              <div className="kpi-cell">
                <div className="kpi-label">العام المالي</div>
                <div className="kpi-val">{year}</div>
              </div>
            </div>
          )}

          <table className="statement-table">
            <thead>
              <tr>
                <th style={{ width: '6%', textAlign: 'center' }}>م</th>
                <th style={{ width: '35%' }}>اسم العضو</th>
                <th style={{ width: '12%', textAlign: 'center' }}>سنة الانضمام</th>
                <th style={{ width: '16%' }}>إجمالي المدفوع</th>
                <th style={{ width: '17%' }}>الحالة لعام {year}</th>
                <th style={{ width: '14%' }}>آخر دفعة</th>
              </tr>
            </thead>
            <tbody>
              {members.length > 0 ? (
                members.map((m, index) => {
                  const badge = getStatusAppearance(m);
                  return (
                    <tr key={m.id || `${startIndex}-${index}`}>
                      <td className="col-center">{startIndex + index + 1}</td>
                      <td className="col-name">{m.name}</td>
                      <td className="col-center">{m.year}</td>
                      <td className="col-money">{Number(m.amount || 0).toLocaleString()} د.ل</td>
                      <td>
                        <span
                          className="status-tag"
                          style={{
                            color: badge.textColor,
                            backgroundColor: badge.bgColor,
                            border: `1px solid ${badge.borderColor}`,
                          }}
                        >
                          <span className="status-dot" style={{ backgroundColor: badge.dotColor }} />
                          {cleanStatusText(m.displayStatus)}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '11.5px', color: '#4b5563' }}>
                        {m.paymentDate ? new Date(m.paymentDate).toLocaleDateString('ar-EG') : '---'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#6b7280' }}>
                    لا توجد بيانات مطابقة لهذا التصنيف.
                  </td>
                </tr>
              )}
              {showTotalRow && members.length > 0 && (
                <tr className="summary-row">
                  <td colSpan={3} className="col-center">
                    الإجمالي الكلي للأعضاء المدرجين ({totalMemberCount} عضو)
                  </td>
                  <td colSpan={3}>{totalAmount.toLocaleString()} د.ل</td>
                </tr>
              )}
            </tbody>
          </table>

          {showTotalRow && (
            <div className="signatures">
              <div className="sig-box">
                <span>أمين الصندوق</span>
                {treasurerStampSrc && (
                  <div className="blue-stamp-wrap" style={{ transform: 'rotate(5deg)' }}>
                    <img src={treasurerStampSrc} alt="ختم أمين الصندوق" className="blue-stamp-img" />
                  </div>
                )}
                <div className="sig-line">الختم والتوقيع</div>
              </div>
              <div className="sig-box">
                <span>اعتماد إدارة الجمعية</span>
                {stampSrc && (
                  <div className="blue-stamp-wrap">
                    <img src={stampSrc} alt="ختم جمعية آل بوعوجة" className="blue-stamp-img" />
                  </div>
                )}
                <div className="sig-line">الختم والتوقيع</div>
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

  useEffect(() => {
    let active = true;
    loadBlueStampAsDataUrl(LOGO_PATH, false).then((url) => {
      if (active && url) setBlueStampPreviewSrc(url);
    });
    loadBlueStampAsDataUrl(TREASURER_STAMP_PATH, true).then((url) => {
      if (active && url) setTreasurerStampPreviewSrc(url);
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
    const [logoSrc, treasurerRaw] = await Promise.all([
      loadImageAsDataUrl(LOGO_PATH),
      loadImageAsDataUrl(TREASURER_STAMP_PATH),
    ]);
    const [stampSrc, treasurerStampSrc] = await Promise.all([
      loadBlueStampAsDataUrl(logoSrc, false),
      loadBlueStampAsDataUrl(treasurerRaw, true),
    ]);

    const bodyMarkup = ReactDOMServer.renderToStaticMarkup(
      <PrintableReportSheet
        members={filteredMembers}
        totalMemberCount={filteredMembers.length}
        title={title}
        year={selectedYear}
        logoSrc={logoSrc}
        stampSrc={stampSrc}
        treasurerStampSrc={treasurerStampSrc}
        totalAmount={totalFilteredAmount}
      />
    );

    const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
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
      }, 250);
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
      const [logoSrc, treasurerRaw] = await Promise.all([
        loadImageAsDataUrl(LOGO_PATH),
        loadImageAsDataUrl(TREASURER_STAMP_PATH),
      ]);
      const [stampSrc, treasurerStampSrc] = await Promise.all([
        loadBlueStampAsDataUrl(logoSrc, false),
        loadBlueStampAsDataUrl(treasurerRaw, true),
      ]);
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
                logoSrc={logoSrc}
                stampSrc={stampSrc}
                treasurerStampSrc={treasurerStampSrc}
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
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <UserCheck className="h-6 w-6 md:h-8 md:w-8 text-primary" />
          <h1 className="text-2xl md:text-3xl font-bold">تقارير وكشوفات الأعضاء</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-background border rounded-lg px-3 py-1 shadow-sm ml-2 h-10">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">سنة التقرير:</span>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[100px] border-none shadow-none focus:ring-0">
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

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy} className="h-10">
              <Copy className="h-4 w-4 ml-2" />
              نسخ
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              className="h-10 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
            >
              <FileSpreadsheet className="h-4 w-4 ml-2" />
              Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportPdf}
              disabled={isExportingPdf}
              className="h-10 text-primary border-primary/20 hover:bg-primary/5"
            >
              {isExportingPdf ? (
                <Loader2 className="h-4 w-4 ml-2 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4 ml-2" />
              )}
              {isExportingPdf ? 'جاري التجهيز...' : 'PDF'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen(true)}
              className="h-10"
            >
              <Eye className="h-4 w-4 ml-2" />
              معاينة الكشف
            </Button>
            <Button variant="default" size="sm" onClick={handlePrintAction} className="h-10">
              <Printer className="h-4 w-4 ml-2" />
              طباعة
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-100 p-4 md:p-6">
          <DialogHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <DialogTitle className="text-right font-bold">معاينة شكل الكشف الرسمي</DialogTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleExportPdf} disabled={isExportingPdf}>
                <FileDown className="h-4 w-4 ml-1" />
                PDF
              </Button>
              <Button size="sm" onClick={handlePrintAction}>
                <Printer className="h-4 w-4 ml-1" />
                طباعة
              </Button>
            </div>
          </DialogHeader>
          <div className="bg-white shadow-xl rounded-md overflow-hidden border">
            <style dangerouslySetInnerHTML={{ __html: REPORT_CSS }} />
            <PrintableReportSheet
              members={filteredMembers}
              totalMemberCount={filteredMembers.length}
              title={getReportTitle()}
              year={selectedYear}
              logoSrc={LOGO_PATH}
              stampSrc={blueStampPreviewSrc}
              treasurerStampSrc={treasurerStampPreviewSrc}
              totalAmount={totalFilteredAmount}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Card className="shadow-lg border-primary/10">
        <CardHeader className="pb-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Filter className="h-5 w-5 text-muted-foreground" />
              فرز البيانات لعام {selectedYear}
            </CardTitle>
            <Tabs value={filter} onValueChange={(v) => setFilter(v as any)} className="w-full xl:w-auto">
              <TabsList className="grid w-full grid-cols-5 h-auto p-1">
                <TabsTrigger value="all" className="flex items-center gap-1 text-[10px] md:text-xs py-2">
                  <Users className="h-3 w-3" />
                  الكل ({processedMembers.length})
                </TabsTrigger>
                <TabsTrigger value="paid" className="flex items-center gap-1 text-[10px] md:text-xs py-2">
                  <CheckCircle2 className="h-3 w-3" />
                  المسددين
                </TabsTrigger>
                <TabsTrigger value="partial" className="flex items-center gap-1 text-[10px] md:text-xs py-2">
                  <AlertCircle className="h-3 w-3" />
                  جزئي
                </TabsTrigger>
                <TabsTrigger value="unpaid" className="flex items-center gap-1 text-[10px] md:text-xs py-2">
                  <UserX className="h-3 w-3" />
                  متعثر
                </TabsTrigger>
                <TabsTrigger
                  value="canceled"
                  className="flex items-center gap-1 text-[10px] md:text-xs py-2 bg-red-50 text-red-600 data-[state=active]:bg-red-600 data-[state=active]:text-white"
                >
                  <ShieldAlert className="h-3 w-3" />
                  ملغى
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40 font-bold">
                  <TableHead className="text-right py-4">#</TableHead>
                  <TableHead className="text-right">اسم العضو</TableHead>
                  <TableHead className="text-right">سنة الانضمام</TableHead>
                  <TableHead className="text-right">إجمالي المدفوع</TableHead>
                  <TableHead className="text-right">الحالة في {selectedYear}</TableHead>
                  <TableHead className="text-right">تاريخ آخر دفعة</TableHead>
                  <TableHead className="text-center">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length > 0 ? (
                  filteredMembers.map((m, index) => (
                    <TableRow
                      key={m.id}
                      className={`hover:bg-muted/20 transition-colors ${m.isCanceled ? 'bg-red-50/30' : ''}`}
                    >
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-semibold">{m.name}</TableCell>
                      <TableCell>{m.year}</TableCell>
                      <TableCell>{m.amount.toLocaleString()} د.ل</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            m.isFullyPaid && !m.isCanceled
                              ? 'bg-secondary/10 text-secondary'
                              : m.isPartial && !m.isCanceled
                              ? 'bg-yellow-500/10 text-yellow-600'
                              : 'bg-destructive/10 text-destructive'
                          }`}
                        >
                          {m.displayStatus}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {m.paymentDate ? new Date(m.paymentDate).toLocaleDateString('ar-EG') : 'غير مسجل'}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant={m.isCanceled ? 'outline' : 'destructive'}
                          size="sm"
                          onClick={() => handleToggleCancel(m)}
                          className="h-8 text-xs"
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
