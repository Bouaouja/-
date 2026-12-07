'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getOfficialAssets, printOfficialDocument, exportHtmlToPdf } from '@/lib/report-utils';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle2, Printer, FileDown, X, ReceiptText } from 'lucide-react';

export interface SubscriptionReceiptData {
  receiptNumber: string;
  memberName: string;
  memberNumber?: string;
  phone?: string;
  year: string;
  paidAmount: number;
  previousBalance: number;
  newTotalBalance: number;
  paymentDate: string;
  paymentMethod?: 'نقدي' | 'تحويل مصرفي' | 'صك';
  staffName: string;
  description: string;
}

export async function buildSubscriptionReceiptHtml(receipt: SubscriptionReceiptData): Promise<string> {
  const assets = await getOfficialAssets();

  return `
    <div class="doc-outer">
      <div class="doc-inner">
        <div class="doc-bismillah">بسم الله الرحمن الرحيم</div>
        <div class="doc-header">
          <div>
            <h1 class="doc-org">جمعية آل بوعوجة</h1>
            <p class="doc-sub">الشؤون المالية واشتراكات الأعضاء</p>
          </div>
          <div class="doc-emblem"><img src="${assets.logoSrc}" alt="شعار الجمعية" /></div>
          <div class="doc-meta">
            <div>رقم الإيصال: <strong style="font-family:monospace;">${receipt.receiptNumber}</strong></div>
            <div>تاريخ الدفع: <strong>${receipt.paymentDate}</strong></div>
            <div>السنة المالية: <strong>${receipt.year}</strong></div>
          </div>
        </div>

        <div class="doc-title">إيصال دفع قيمة اشتراك</div>

        <div style="display:flex;justify-content:space-between;align-items:center;background:#ecfdf5;border:1px solid #10b981;border-radius:8px;padding:12px 16px;margin-bottom:14px;">
          <div>
            <div style="font-size:12px;color:#065f46;font-weight:700;">وصلنا من العضو المحترم</div>
            <div style="font-size:18px;font-weight:800;color:#111827;margin-top:2px;">${receipt.memberName}</div>
          </div>
          <div style="text-align:left;">
            <div style="font-size:12px;color:#065f46;font-weight:700;">المبلغ المدفوع</div>
            <div style="font-size:22px;font-weight:800;color:#047857;">${receipt.paidAmount.toLocaleString()} د.ل</div>
          </div>
        </div>

        <table class="doc-table">
          <tbody>
            <tr>
              <th style="width:32%;">اسم العضو</th>
              <td>${receipt.memberName}</td>
            </tr>
            ${receipt.memberNumber ? `<tr><th>رقم العضوية</th><td style="font-family:monospace;">${receipt.memberNumber}</td></tr>` : ''}
            <tr>
              <th>رقم الهاتف</th>
              <td style="font-family:monospace;">${receipt.phone || '---'}</td>
            </tr>
            <tr>
              <th>البيان</th>
              <td>${receipt.description}</td>
            </tr>
            <tr>
              <th>طريقة الدفع</th>
              <td>${receipt.paymentMethod || 'نقدي'}</td>
            </tr>
            <tr>
              <th>الرصيد السابق</th>
              <td>${receipt.previousBalance.toLocaleString()} د.ل</td>
            </tr>
            <tr>
              <th>إجمالي الرصيد بعد السداد</th>
              <td style="font-weight:800;color:#047857;">${receipt.newTotalBalance.toLocaleString()} د.ل</td>
            </tr>
            <tr>
              <th>المستلم (أمين الصندوق / الموظف)</th>
              <td>${receipt.staffName}</td>
            </tr>
          </tbody>
        </table>

        <div class="doc-signatures">
          <div class="doc-stamp-card">
            <div class="doc-stamp-inner">
              <div class="doc-stamp-head"><span>أمين الصندوق</span><span class="doc-stamp-org">جمعية آل بوعوجة</span></div>
              <div class="doc-stamp-body">
                <div class="doc-stamp"><img src="${assets.treasurerStampSrc}" alt="ختم أمين الصندوق" /></div>
                <div class="doc-sig-slot"><img src="${assets.treasurerSignatureSrc}" alt="توقيع أمين الصندوق" class="doc-signature-img" /><span class="doc-sig-caption">توقيع أمين الصندوق</span></div>
              </div>
              <div class="doc-stamp-foot">الختم والتوقيع الرسمي</div>
            </div>
          </div>
          <div class="doc-stamp-card is-admin">
            <div class="doc-stamp-inner">
              <div class="doc-stamp-head"><span>اعتماد إدارة الجمعية</span><span class="doc-stamp-org">جمعية آل بوعوجة</span></div>
              <div class="doc-stamp-body">
                <div class="doc-stamp is-admin"><img src="${assets.adminStampSrc}" alt="ختم إدارة الجمعية" /></div>
                <div class="doc-sig-slot"><span class="doc-sig-caption" style="margin-top:28px;">يعتمد / الختم الرسمي</span></div>
              </div>
              <div class="doc-stamp-foot">الختم والاعتماد الإداري</div>
            </div>
          </div>
        </div>

        <div class="doc-footer">
          <span>جمعية آل بوعوجة — إيصال دفع اشتراك رسمي</span>
          <span>رقم المرجع: ${receipt.receiptNumber}</span>
        </div>
      </div>
    </div>
  `;
}

interface SubscriptionReceiptCardProps {
  receipt: SubscriptionReceiptData;
  onClose?: () => void;
}

export default function SubscriptionReceiptCard({ receipt, onClose }: SubscriptionReceiptCardProps) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<'print' | 'pdf' | null>(null);

  const handlePrint = async () => {
    setBusy('print');
    try {
      const html = await buildSubscriptionReceiptHtml(receipt);
      await printOfficialDocument(`إيصال دفع - ${receipt.memberName}`, html);
    } finally {
      setBusy(null);
    }
  };

  const handlePdf = async () => {
    setBusy('pdf');
    try {
      const html = await buildSubscriptionReceiptHtml(receipt);
      await exportHtmlToPdf(`ايصال_دفع_${receipt.memberName}_${receipt.year}.pdf`, html);
      toast({ title: 'تم التحميل', description: 'تم حفظ إيصال الدفع بصيغة PDF.' });
    } catch {
      toast({ variant: 'destructive', title: 'خطأ', description: 'تعذر إنشاء ملف PDF.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="border-2 border-emerald-500/40 bg-emerald-500/5 shadow-md">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <ReceiptText className="h-4 w-4 text-emerald-600" />
              إيصال دفع اشتراك جاهز
            </CardTitle>
            <p className="text-xs text-muted-foreground font-mono">رقم الإيصال: {receipt.receiptNumber}</p>
          </div>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="إغلاق الإيصال">
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-xl border bg-background p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-sm">
          <div>
            <span className="text-xs text-muted-foreground block">اسم العضو</span>
            <strong className="text-base">{receipt.memberName}</strong>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">المبلغ المدفوع</span>
            <strong className="text-base text-emerald-600">{receipt.paidAmount.toLocaleString()} د.ل</strong>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">سنة الاشتراك</span>
            <strong>{receipt.year}</strong>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">تاريخ الدفع</span>
            <strong>{receipt.paymentDate}</strong>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">طريقة الدفع</span>
            <strong>{receipt.paymentMethod || 'نقدي'}</strong>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">إجمالي الرصيد الحالي</span>
            <strong className="text-primary">{receipt.newTotalBalance.toLocaleString()} د.ل</strong>
          </div>
          <div className="sm:col-span-2 md:col-span-3 pt-2 border-t flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
            <span>البيان: {receipt.description}</span>
            <span>المستلم: {receipt.staffName}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 justify-end">
          <Button variant="outline" onClick={handlePdf} disabled={busy !== null}>
            <FileDown className="ml-2 h-4 w-4 text-primary" />
            {busy === 'pdf' ? 'جاري التحميل...' : 'تحميل الإيصال PDF'}
          </Button>
          <Button onClick={handlePrint} disabled={busy !== null} className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <Printer className="ml-2 h-4 w-4" />
            {busy === 'print' ? 'جاري التجهيز...' : 'طباعة إيصال الدفع'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
