import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Render a DOM node to a multi-page A4 PDF (Arabic renders exactly as on screen
 * because the browser paints it before we slice it into pages).
 */
export async function exportNodeToPDF(node, filename = 'report.pdf') {
  const canvas = await html2canvas(node, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    logging: false,
    windowWidth: node.scrollWidth,
  });

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imageWidth = pageWidth;
  const imageHeight = (canvas.height * imageWidth) / canvas.width;
  const image = canvas.toDataURL('image/jpeg', 0.94);

  let remaining = imageHeight;
  let position = 0;

  pdf.addImage(image, 'JPEG', 0, position, imageWidth, imageHeight);
  remaining -= pageHeight;

  while (remaining > 0) {
    position = remaining - imageHeight;
    pdf.addPage();
    pdf.addImage(image, 'JPEG', 0, position, imageWidth, imageHeight);
    remaining -= pageHeight;
  }

  pdf.save(filename);
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
