/**
 * Export: game bundle and PDF. Node.js only.
 */
export const EXPORT_ENTRY = 'export' as const;

export {
  renderPdf,
  type RenderPdfOptions,
  type RenderPdfResult,
} from './pdf/render-pdf.js';
