'use client';

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const LOGO_PATH = '/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg';
export const TREASURER_STAMP_PATH = '/assets/aistudio/IMG_20261128_201054_07eefd24.jpg';

export async function loadImageAsDataUrl(path: string): Promise<string> {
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

export async function loadBlueStampAsDataUrl(pathOrDataUrl: string, cropToDarkBounds = false): Promise<string> {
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

export async function getOfficialAssets(): Promise<{
  logoSrc: string;
  adminStampSrc: string;
  treasurerStampSrc: string;
}> {
  const [logoSrc, treasurerRaw] = await Promise.all([
    loadImageAsDataUrl(LOGO_PATH),
    loadImageAsDataUrl(TREASURER_STAMP_PATH),
  ]);
  const [adminStampSrc, treasurerStampSrc] = await Promise.all([
    loadBlueStampAsDataUrl(logoSrc, false),
    loadBlueStampAsDataUrl(treasurerRaw, true),
  ]);
  return { logoSrc, adminStampSrc, treasurerStampSrc };
}

export const OFFICIAL_PRINT_BASE_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap');
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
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
  .doc-outer { border: 1.5px solid #1f2937; padding: 4px; background: #fff; }
  .doc-inner { border: 0.75px solid #9ca3af; padding: 18px 22px; background: #fff; }
  .doc-bismillah { text-align: center; font-family: 'Amiri', serif; font-size: 16px; font-weight: 700; color: #374151; margin-bottom: 10px; }
  .doc-header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 2px solid #111827; }
  .doc-org { margin: 0; font-family: 'Amiri', serif; font-size: 24px; font-weight: 700; color: #111827; }
  .doc-sub { margin: 2px 0 0; font-size: 12px; color: #4b5563; font-weight: 600; }
  .doc-emblem { width: 76px; height: 76px; border-radius: 50%; border: 1.5px solid #111827; padding: 3px; background: #fff; overflow: hidden; }
  .doc-emblem img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; display: block; }
  .doc-meta { text-align: left; font-size: 11.5px; color: #374151; line-height: 1.7; }
  .doc-title { margin: 14px 0 12px; padding: 8px 12px; text-align: center; border-top: 1px solid #d1d5db; border-bottom: 1px solid #d1d5db; background: #f9fafb; font-family: 'Amiri', 'Cairo', serif; font-size: 19px; font-weight: 700; }
  .doc-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
  .doc-table th { background: #f3f4f6; color: #111827; font-weight: 800; padding: 8px; text-align: right; border: 1px solid #9ca3af; }
  .doc-table td { padding: 7px 8px; border: 1px solid #e5e7eb; text-align: right; }
  .doc-table tbody tr:nth-child(even) { background: #f9fafb; }
  .doc-signatures { margin-top: 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 32px; padding: 8px 16px 4px; align-items: end; }
  .doc-sig-box { text-align: center; font-size: 12px; color: #374151; font-weight: 700; display: flex; flex-direction: column; align-items: center; }
  .doc-stamp { width: 92px; height: 92px; margin: 4px auto -12px; transform: rotate(-6deg); opacity: 0.9; }
  .doc-stamp img { width: 100%; height: 100%; object-fit: contain; }
  .doc-sig-line { margin-top: 16px; width: 165px; border-top: 1px dashed #9ca3af; padding-top: 4px; font-size: 10.5px; color: #6b7280; }
  .doc-footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 10.5px; color: #6b7280; }
`;

export async function printOfficialDocument(title: string, bodyHtml: string, extraCss = '') {
  const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>${OFFICIAL_PRINT_BASE_CSS}${extraCss}</style>
</head>
<body>${bodyHtml}</body>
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

  try {
    if (pri.document.fonts?.ready) await pri.document.fonts.ready;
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
    // ignore
  }

  setTimeout(() => {
    pri.focus();
    pri.print();
    setTimeout(cleanup, 60000);
  }, 250);
}

export async function exportHtmlToPdf(filename: string, bodyHtml: string, extraCss = '') {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.background = '#ffffff';
  container.style.zIndex = '-1';
  container.innerHTML = `<style>${OFFICIAL_PRINT_BASE_CSS}${extraCss}</style><div style="width:794px;padding:12px;background:#fff">${bodyHtml}</div>`;
  document.body.appendChild(container);

  try {
    if (document.fonts?.ready) await document.fonts.ready;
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
    await new Promise((r) => setTimeout(r, 150));

    const canvas = await html2canvas(container.lastElementChild as HTMLElement, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgData = canvas.toDataURL('image/png');
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, Math.min(imgHeight, pdfHeight), undefined, 'FAST');
    pdf.save(filename);
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  title: string,
  headers: string[],
  rows: (string | number)[][],
  colWidths?: number[]
) {
  const todayStr = new Date().toLocaleDateString('ar-EG');
  const sheetData: (string | number)[][] = [
    [`جمعية آل بوعوجة — ${title}`],
    [`تاريخ الاستخراج: ${todayStr}`, `عدد السجلات: ${rows.length}`],
    [],
    headers,
    ...rows,
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  if (headers.length > 1) {
    worksheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
  }
  if (colWidths) {
    worksheet['!cols'] = colWidths.map((wch) => ({ wch }));
  } else {
    worksheet['!cols'] = headers.map(() => ({ wch: 22 }));
  }
  worksheet['!views'] = [{ rightToLeft: true }];
  const workbook = XLSX.utils.book_new();
  workbook.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename);
}
