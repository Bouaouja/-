'use client';

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const LOGO_PATH = '/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg';
export const TREASURER_STAMP_PATH = '/assets/aistudio/IMG_20261128_201054_07eefd24.jpg';
export const TREASURER_SIGNATURE_PATH = '/assets/aistudio/IMG_20261206_194334_d5f3bf78.png';
export const TREASURER_NAME = 'عبدالمالك عطية جبريل';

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

export async function loadTransparentSignatureAsDataUrl(pathOrDataUrl: string): Promise<string> {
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
        const h = img.naturalHeight || img.height || 200;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const px = imgData.data;
        let minX = w, minY = h, maxX = 0, maxY = 0;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            if (a < 20 || lum > 235) {
              px[i + 3] = 0;
            } else {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);

        if (maxX > minX && maxY > minY) {
          const pad = 6;
          minX = Math.max(0, minX - pad);
          minY = Math.max(0, minY - pad);
          maxX = Math.min(w - 1, maxX + pad);
          maxY = Math.min(h - 1, maxY + pad);
          const cw = maxX - minX + 1;
          const ch = maxY - minY + 1;
          const out = document.createElement('canvas');
          out.width = cw;
          out.height = ch;
          const outCtx = out.getContext('2d');
          if (outCtx) {
            outCtx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
            resolve(out.toDataURL('image/png'));
            return;
          }
        }
        resolve(canvas.toDataURL('image/png'));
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
  treasurerSignatureSrc: string;
}> {
  const [logoSrc, treasurerRaw, sigRaw] = await Promise.all([
    loadImageAsDataUrl(LOGO_PATH),
    loadImageAsDataUrl(TREASURER_STAMP_PATH),
    loadImageAsDataUrl(TREASURER_SIGNATURE_PATH),
  ]);
  const [adminStampSrc, treasurerStampSrc, treasurerSignatureSrc] = await Promise.all([
    loadBlueStampAsDataUrl(logoSrc, false),
    loadBlueStampAsDataUrl(treasurerRaw, true),
    loadTransparentSignatureAsDataUrl(sigRaw),
  ]);
  return { logoSrc, adminStampSrc, treasurerStampSrc, treasurerSignatureSrc };
}

export const OFFICIAL_PRINT_BASE_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap');
  @page { size: A4 portrait; margin: 9mm; }
  * { box-sizing: border-box; }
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
  .doc-outer { border: 1.5px solid #1e3a8a; padding: 4px; background: #fff; border-radius: 4px; }
  .doc-inner { border: 1px solid #cbd5e1; border-top: 4px solid #1e3a8a; padding: 16px 20px 14px; background: #fff; }
  .doc-bismillah { text-align: center; font-family: 'Amiri', serif; font-size: 16px; font-weight: 700; color: #334155; margin-bottom: 10px; }
  .doc-header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; padding-bottom: 12px; border-bottom: 1.5px solid #cbd5e1; }
  .doc-org { margin: 0; font-family: 'Amiri', serif; font-size: 24px; font-weight: 700; color: #0f172a; }
  .doc-sub { margin: 2px 0 0; font-size: 12px; color: #475569; font-weight: 600; }
  .doc-emblem { width: 76px; height: 76px; border-radius: 50%; border: 2px solid #1e3a8a; box-shadow: 0 0 0 3px #f1f5f9; padding: 3px; background: #fff; overflow: hidden; }
  .doc-emblem img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; display: block; }
  .doc-meta { text-align: left; font-size: 11.5px; color: #475569; line-height: 1.75; font-variant-numeric: tabular-nums; }
  .doc-meta strong { color: #0f172a; }
  .doc-title { margin: 14px 0 12px; padding: 8px 12px; text-align: center; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; background: #f8fafc; color: #1e3a8a; font-family: 'Amiri', 'Cairo', serif; font-size: 19px; font-weight: 700; }
  .doc-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; border: 1px solid #cbd5e1; }
  .doc-table th { background: #1e3a8a; color: #ffffff; font-weight: 700; padding: 8px 10px; text-align: right; border-left: 1px solid rgba(255,255,255,0.18); }
  .doc-table td { padding: 7.5px 10px; border-bottom: 1px solid #e2e8f0; border-left: 1px solid #e2e8f0; text-align: right; font-variant-numeric: tabular-nums; }
  .doc-table tbody tr:nth-child(even) { background: #f8fafc; }
  .doc-signatures { margin-top: 18px; display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 20px; padding: 8px 4px 2px; align-items: stretch; }
  .doc-stamp-card { border: 2px solid #1641b8; border-radius: 7px; padding: 3px; background: rgba(239, 246, 255, 0.28); transform: rotate(-1deg); }
  .doc-stamp-card.is-admin { transform: rotate(1deg); }
  .doc-stamp-inner { border: 1px solid rgba(22, 65, 184, 0.55); border-radius: 4px; padding: 6px 10px; height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
  .doc-stamp-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-bottom: 4px; border-bottom: 1px dashed rgba(22, 65, 184, 0.45); font-size: 11.5px; font-weight: 800; color: #1641b8; }
  .doc-stamp-org { font-size: 9.5px; font-weight: 700; opacity: 0.85; }
  .doc-stamp-body { display: flex; align-items: center; justify-content: space-around; gap: 8px; padding: 6px 2px; min-height: 82px; }
  .doc-stamp { width: 76px; height: 76px; flex-shrink: 0; transform: rotate(4deg); opacity: 0.94; display: flex; align-items: center; justify-content: center; }
  .doc-stamp.is-admin { transform: rotate(-5deg); }
  .doc-stamp img { width: 100%; height: 100%; object-fit: contain; display: block; }
  .doc-sig-slot { flex: 1; min-width: 0; max-width: 165px; height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; }
  .doc-signature-img { width: 100%; height: 44px; object-fit: contain; display: block; transform: rotate(-2deg); pointer-events: none; }
  .doc-sig-caption { font-size: 9px; font-weight: 700; color: #1641b8; opacity: 0.85; border-top: 1px dotted rgba(22, 65, 184, 0.5); padding-top: 2px; width: 90%; text-align: center; }
  .doc-stamp-foot { border-top: 1px dashed rgba(22, 65, 184, 0.35); padding-top: 3px; text-align: center; font-size: 9.5px; font-weight: 700; color: #1641b8; }
  .doc-footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
`;

export async function printOfficialDocument(title: string, bodyHtml: string, extraCss = '') {
  const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet" />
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
