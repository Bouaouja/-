'use client';

import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const LOGO_PATH = '/assets/aistudio/IMG-20261124-WA0000_d397d66d.jpg';
export const TREASURER_STAMP_PATH = '/assets/aistudio/IMG_20261128_201054_07eefd24.jpg';
export const TREASURER_SIGNATURE_PATH = '/assets/aistudio/IMG_20261206_194334_d5f3bf78.png';
export const TREASURER_NAME = 'عبدالمالك عطية جبريل';

export function formatPaymentDate(raw?: string, fallback = '---'): string {
  if (!raw || !raw.trim()) return fallback;
  const trimmed = raw.trim();
  if (trimmed === 'غير مسجل' || trimmed === 'Invalid Date') return fallback;
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('ar-EG');
  }
  return trimmed;
}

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
  @page { size: A4 portrait; margin: 8mm; }
  *, *::before, *::after { box-sizing: border-box; }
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
  .doc-page {
    width: 100%;
    max-width: 100%;
    margin: 0 auto;
    overflow: visible;
  }
  .doc-outer {
    width: 100%;
    max-width: 100%;
    border: 2px solid #1e3a8a;
    padding: 3px;
    background: #fff;
    border-radius: 4px;
    overflow: visible;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .doc-inner {
    width: 100%;
    border: 1.5px solid #64748b;
    border-top: 4px solid #1e3a8a;
    padding: 10px 14px 8px;
    background: #fff;
    overflow: visible;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .doc-bismillah { text-align: center; font-family: 'Amiri', serif; font-size: 14.5px; font-weight: 700; color: #334155; margin: 0 0 4px; line-height: 1.35; }
  .doc-header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; padding-bottom: 8px; border-bottom: 1.5px solid #cbd5e1; break-inside: avoid; page-break-inside: avoid; }
  .doc-org { margin: 0; font-family: 'Amiri', serif; font-size: 22px; font-weight: 700; color: #0f172a; }
  .doc-sub { margin: 2px 0 0; font-size: 11px; color: #475569; font-weight: 600; }
  .doc-emblem { width: 64px; height: 64px; border-radius: 50%; border: 2px solid #1e3a8a; box-shadow: 0 0 0 3px #f1f5f9; padding: 3px; background: #fff; overflow: hidden; flex-shrink: 0; }
  .doc-emblem img { width: 100%; height: 100%; object-fit: contain; border-radius: 50%; display: block; }
  .doc-meta { text-align: left; font-size: 10.5px; color: #475569; line-height: 1.65; font-variant-numeric: tabular-nums; }
  .doc-meta strong { color: #0f172a; }
  .doc-title { margin: 7px 0; padding: 5px 10px; text-align: center; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; background: #f8fafc; color: #1e3a8a; font-family: 'Amiri', 'Cairo', serif; font-size: 17px; font-weight: 700; break-inside: avoid; page-break-inside: avoid; }
  .doc-table { width: 100%; max-width: 100%; border-collapse: collapse; font-size: 10.8px; margin-top: 6px; border: 1px solid #cbd5e1; table-layout: auto; word-wrap: break-word; overflow-wrap: break-word; page-break-inside: auto; break-inside: auto; }
  .doc-table thead { display: table-header-group; }
  .doc-table th { background: #1e3a8a; color: #ffffff; font-weight: 700; padding: 6px 8px; text-align: right; border-left: 1px solid rgba(255,255,255,0.18); overflow-wrap: anywhere; word-break: break-word; }
  .doc-table th:last-child { border-left: none; }
  .doc-table td { padding: 5px 8px; border-bottom: 1px solid #e2e8f0; border-left: 1px solid #e2e8f0; text-align: right; font-variant-numeric: tabular-nums; vertical-align: middle; overflow-wrap: anywhere; word-break: break-word; line-height: 1.35; }
  .doc-table td:last-child { border-left: none; }
  .doc-table tbody tr { break-inside: avoid; page-break-inside: avoid; }
  .doc-table tbody tr:nth-child(even) { background: #f8fafc; }
  .doc-closing { break-inside: avoid; page-break-inside: avoid; }
  .doc-signatures { margin-top: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 4px 16px 2px; align-items: end; break-inside: avoid; page-break-inside: avoid; }
  .doc-sig-box { text-align: center; font-size: 11.5px; color: #1e3a8a; font-weight: 700; display: flex; flex-direction: column; align-items: center; }
  .doc-sig-slot { width: 150px; height: 34px; margin: 2px auto 2px; display: flex; align-items: center; justify-content: center; }
  .doc-signature-img { width: 100%; height: 100%; object-fit: contain; display: block; transform: rotate(-2deg); pointer-events: none; }
  .doc-stamp { width: 72px; height: 72px; margin: 2px auto 0; transform: rotate(-6deg); opacity: 0.92; display: flex; align-items: center; justify-content: center; }
  .doc-stamp img { width: 100%; height: 100%; object-fit: contain; }
  .doc-sig-line { margin-top: 4px; width: 156px; border-top: 1px solid #94a3b8; padding-top: 2px; font-size: 9.5px; color: #64748b; font-weight: 600; }
  .doc-footer { margin-top: 8px; padding-top: 5px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; break-inside: avoid; page-break-inside: avoid; }
  @media print {
    .no-print, button, nav, aside { display: none !important; }
    html, body { width: 100% !important; height: auto !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; }
    .doc-page { margin: 0 !important; padding: 0 !important; overflow: visible !important; }
  }
`;

export function paginateDocumentItems<T>(
  items: T[],
  options: { singlePageMax?: number; firstPageMax?: number; middlePageMax?: number; lastPageMax?: number } = {}
): { items: T[]; startIndex: number }[] {
  const singlePageMax = options.singlePageMax ?? 14;
  const firstPageMax = options.firstPageMax ?? 20;
  const middlePageMax = options.middlePageMax ?? 24;
  const lastPageMax = options.lastPageMax ?? 16;

  if (items.length === 0) return [{ items: [], startIndex: 0 }];
  if (items.length <= singlePageMax) return [{ items, startIndex: 0 }];

  const pages: { items: T[]; startIndex: number }[] = [];
  const firstCount = items.length <= firstPageMax ? singlePageMax : firstPageMax;
  pages.push({ items: items.slice(0, firstCount), startIndex: 0 });

  let cursor = firstCount;
  while (cursor < items.length) {
    const remaining = items.length - cursor;
    if (remaining <= lastPageMax) {
      pages.push({ items: items.slice(cursor), startIndex: cursor });
      break;
    }
    const take = remaining <= middlePageMax ? Math.max(1, lastPageMax - 1) : middlePageMax;
    pages.push({ items: items.slice(cursor, cursor + take), startIndex: cursor });
    cursor += take;
  }
  return pages;
}

function scopePrintCssForPdfContainer(css: string): string {
  return css
    .replace(/@page\s*\{[^}]*\}/g, '')
    .replace(/html\s*,\s*body/g, '.pdf-render-scope');
}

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
  iframe.style.left = '-99999px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = 'auto';
  iframe.style.minHeight = '1123px';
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

  const waitReady = (async () => {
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
  })();

  await Promise.race([waitReady, new Promise((r) => setTimeout(r, 2500))]);

  setTimeout(() => {
    pri.focus();
    pri.print();
    setTimeout(cleanup, 60000);
  }, 200);
}

function buildMeasuredTablePdfPages(scopeEl: HTMLElement, pageBudgetPx: number): HTMLElement[] | null {
  const outer = scopeEl.querySelector('.doc-outer') as HTMLElement | null;
  const inner = scopeEl.querySelector('.doc-inner') as HTMLElement | null;
  const table = inner?.querySelector('table.doc-table') as HTMLTableElement | null;
  const tbody = table?.querySelector('tbody') as HTMLTableSectionElement | null;
  if (!outer || !inner || !table || !tbody) return null;

  const rows = Array.from(tbody.querySelectorAll('tr'));
  if (rows.length === 0) return null;

  const innerChildren = Array.from(inner.children) as HTMLElement[];
  const tableIdx = innerChildren.indexOf(table);
  if (tableIdx === -1) return null;

  const preTableEls = innerChildren.slice(0, tableIdx);
  const postTableEls = innerChildren.slice(tableIdx + 1);

  const thead = table.querySelector('thead');
  const theadH = thead ? thead.getBoundingClientRect().height : 0;
  const preTableH = preTableEls.reduce((s, el) => s + el.getBoundingClientRect().height + 8, 0);
  const postTableH = postTableEls.reduce((s, el) => s + el.getBoundingClientRect().height + 10, 0);
  const frameOverhead = 40;
  const usableBudget = pageBudgetPx - frameOverhead;

  // Compact header height on continuation pages (doc-header + doc-title only)
  const headerOnlyEls = preTableEls.filter(
    (el) => el.classList.contains('doc-header') || el.classList.contains('doc-title')
  );
  const compactPreH = headerOnlyEls.reduce((s, el) => s + el.getBoundingClientRect().height + 8, 0);

  const rowHeights = rows.map((r) => r.getBoundingClientRect().height);
  const pages: { start: number; end: number }[] = [];

  let cursor = 0;
  let pageNum = 0;
  while (cursor < rows.length) {
    const baseH = (pageNum === 0 ? preTableH : compactPreH) + theadH + 8;
    let used = baseH;
    let end = cursor;
    while (end < rows.length) {
      const nextH = rowHeights[end];
      if (end > cursor && used + nextH > usableBudget) break;
      used += nextH;
      end++;
    }
    pages.push({ start: cursor, end });
    cursor = end;
    pageNum++;
  }

  // Ensure closing signatures + footer fit on last page without overflowing
  const lastIdx = pages.length - 1;
  const lastBatch = pages[lastIdx];
  const lastBaseH = (lastIdx === 0 ? preTableH : compactPreH) + theadH + 8;
  const lastRowsH = rowHeights.slice(lastBatch.start, lastBatch.end).reduce((a, b) => a + b, 0);
  if (lastBaseH + lastRowsH + postTableH > usableBudget) {
    // Move up to a few trailing rows onto a new closing page with the footer/signatures
    let splitAt = lastBatch.end;
    let movedRowsH = 0;
    while (splitAt > lastBatch.start + 1 && lastBaseH + lastRowsH - movedRowsH + postTableH > usableBudget) {
      splitAt--;
      movedRowsH += rowHeights[splitAt];
    }
    if (splitAt > lastBatch.start && splitAt < lastBatch.end) {
      pages[lastIdx] = { start: lastBatch.start, end: splitAt };
      pages.push({ start: splitAt, end: lastBatch.end });
    } else if (lastBaseH + lastRowsH + postTableH > usableBudget) {
      // Closing block doesn't fit after rows; give it a clean closing page
      pages.push({ start: lastBatch.end, end: lastBatch.end });
    }
  }

  return pages.map((batch, idx) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'pdf-page-wrapper';
    wrapper.style.width = '794px';
    wrapper.style.padding = '8px';
    wrapper.style.background = '#ffffff';

    const outerClone = outer.cloneNode(false) as HTMLElement;
    const innerClone = inner.cloneNode(false) as HTMLElement;

    const hdrSource = idx === 0 ? preTableEls : headerOnlyEls;
    hdrSource.forEach((el) => innerClone.appendChild(el.cloneNode(true)));

    if (batch.end > batch.start) {
      const tableClone = table.cloneNode(false) as HTMLTableElement;
      if (thead) tableClone.appendChild(thead.cloneNode(true));
      const tbodyClone = document.createElement('tbody');
      for (let i = batch.start; i < batch.end; i++) {
        tbodyClone.appendChild(rows[i].cloneNode(true));
      }
      tableClone.appendChild(tbodyClone);
      innerClone.appendChild(tableClone);
    }

    if (idx === pages.length - 1) {
      postTableEls.forEach((el) => innerClone.appendChild(el.cloneNode(true)));
    } else {
      const footerEl = postTableEls.find(
        (el) => el.classList.contains('doc-footer') || el.querySelector('.doc-footer')
      );
      if (footerEl) {
        const footerClone = footerEl.classList.contains('doc-footer')
          ? (footerEl.cloneNode(true) as HTMLElement)
          : (footerEl.querySelector('.doc-footer')!.cloneNode(true) as HTMLElement);
        innerClone.appendChild(footerClone);
      }
    }

    outerClone.appendChild(innerClone);
    wrapper.appendChild(outerClone);
    return wrapper;
  });
}

export async function exportHtmlToPdf(filename: string, bodyHtml: string, extraCss = '') {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.background = '#ffffff';
  container.style.zIndex = '-1';
  const scopedCss = scopePrintCssForPdfContainer(`${OFFICIAL_PRINT_BASE_CSS}${extraCss}`);
  container.innerHTML = `<style>${scopedCss}</style><div class="pdf-render-scope" dir="rtl" style="width:794px;padding:8px;background:#fff">${bodyHtml}</div>`;
  document.body.appendChild(container);

  try {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]);
    }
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
    await new Promise((r) => setTimeout(r, 150));

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const margin = 6;
    const usableW = pdfWidth - margin * 2;
    const usableH = pdfHeight - margin * 2;
    const pageBudgetPx = Math.floor((794 * usableH) / usableW);

    const scopeEl = container.querySelector('.pdf-render-scope') as HTMLElement;
    let renderPages: HTMLElement[] = [];

    const explicitPages = Array.from(
      container.querySelectorAll('.pdf-page-wrapper')
    ) as HTMLElement[];

    if (explicitPages.length > 0) {
      renderPages = explicitPages;
    } else if (scopeEl && scopeEl.scrollHeight > pageBudgetPx) {
      const measured = buildMeasuredTablePdfPages(scopeEl, pageBudgetPx);
      if (measured && measured.length > 0) {
        scopeEl.innerHTML = '';
        measured.forEach((p) => scopeEl.appendChild(p));
        renderPages = measured;
      }
    }

    if (renderPages.length > 0) {
      for (let i = 0; i < renderPages.length; i++) {
        if (i > 0) pdf.addPage();
        const canvas = await html2canvas(renderPages[i], {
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
    } else {
      const targetEl = scopeEl || (container.lastElementChild as HTMLElement);
      const canvas = await html2canvas(targetEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: 794,
        windowWidth: 794,
      });
      const ratio = Math.min(usableW / canvas.width, usableH / canvas.height);
      const drawW = canvas.width * ratio;
      const drawH = canvas.height * ratio;
      const offsetX = margin + (usableW - drawW) / 2;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', offsetX, margin, drawW, drawH, undefined, 'FAST');
    }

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
