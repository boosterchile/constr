import { RFQ, SupplierQuote, ProcessBackupRecord, DriveSubfolderCategory } from '../types';

export const DRIVE_SUBFOLDERS: Array<{
  category: DriveSubfolderCategory;
  name: string;
  label: string;
  description: string;
  iconColor: string;
}> = [
  {
    category: '01_bases',
    name: '01_Bases_y_Especificaciones',
    label: '01. Bases & EETT',
    description: 'Especificaciones técnicas, cubicaciones oficiales y bases de cotización de la obra.',
    iconColor: 'text-indigo-600 bg-indigo-50 border-indigo-200',
  },
  {
    category: '02_cotizaciones',
    name: '02_Cotizaciones_Recibidas',
    label: '02. Cotizaciones de Proveedores',
    description: 'Archivos originales (PDF, Excel, Word, Imagen) recibidos vía portal o analizados por IA.',
    iconColor: 'text-amber-600 bg-amber-50 border-amber-200',
  },
  {
    category: '03_cuadro_comparativo',
    name: '03_Cuadro_Comparativo_y_Adjudicacion',
    label: '03. Cuadros Comparativos & Adjudicación',
    description: 'Matrices comparativas exportadas a Excel, informes ejecutivos IA y actas de adjudicación firmadas.',
    iconColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  },
  {
    category: '04_ordenes_y_respaldos',
    name: '04_Ordenes_de_Compra_y_Respaldos',
    label: '04. Órdenes de Compra & Garantías',
    description: 'Respaldos de Órdenes de Compra (OC), boletas de garantía y certificados de calidad.',
    iconColor: 'text-blue-600 bg-blue-50 border-blue-200',
  },
];

export function getRfqDriveRootPath(rfq: RFQ): string {
  const safeTitle = rfq.title.slice(0, 32).replace(/[\/\\:*?"<>|]/g, '').trim();
  return `Google Drive/Obras 2026/${rfq.projectName}/Cotizaciones/${rfq.code} - ${safeTitle}`;
}

export function generateIntegrityHash(seed: string): string {
  // Deterministic pseudo SHA-256 for process verification
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  const hex2 = ((Math.abs(hash) * 31) >>> 0).toString(16).padStart(8, '0');
  return `SHA256:${hex}${hex2}c4f9a0`.toUpperCase();
}

/**
 * Creates initial backup records when a new RFQ is registered
 */
export function createInitialRfqBackups(rfq: RFQ): ProcessBackupRecord[] {
  const rootPath = getRfqDriveRootPath(rfq);
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

  return [
    {
      id: `bk-spec-${rfq.id}`,
      backupCode: `BK-${rfq.code}-01`,
      rfqId: rfq.id,
      rfqCode: rfq.code,
      projectName: rfq.projectName,
      subfolderCategory: '01_bases',
      subfolderName: '01_Bases_y_Especificaciones',
      fullDrivePath: `${rootPath}/01_Bases_y_Especificaciones`,
      fileName: `EETT_Bases_Tecnicas_${rfq.code}.pdf`,
      fileType: 'pdf',
      fileSize: '1.85 MB',
      source: 'generacion_rfq',
      integrityHash: generateIntegrityHash(`spec-${rfq.code}-${dateStr}`),
      timestamp: `${dateStr} ${timeStr}`,
      status: 'certificado',
      description: `Bases técnicas y especificaciones oficiales para ${rfq.title}`,
      driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/01_bases`,
    },
    {
      id: `bk-cub-${rfq.id}`,
      backupCode: `BK-${rfq.code}-02`,
      rfqId: rfq.id,
      rfqCode: rfq.code,
      projectName: rfq.projectName,
      subfolderCategory: '01_bases',
      subfolderName: '01_Bases_y_Especificaciones',
      fullDrivePath: `${rootPath}/01_Bases_y_Especificaciones`,
      fileName: `Listado_Cubicaciones_Oficial_${rfq.code}.xlsx`,
      fileType: 'excel',
      fileSize: '410 KB',
      source: 'generacion_rfq',
      integrityHash: generateIntegrityHash(`cub-${rfq.code}-${dateStr}`),
      timestamp: `${dateStr} ${timeStr}`,
      status: 'sincronizado',
      description: `Planilla de cubicaciones solicitadas a obra (${rfq.itemsRequested.length} partidas)`,
      driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/01_bases`,
    },
  ];
}

/**
 * Creates a backup record when a quote is submitted or uploaded
 */
export function createQuoteBackupRecord(quote: SupplierQuote, rfq: RFQ): ProcessBackupRecord {
  const rootPath = getRfqDriveRootPath(rfq);
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  const safeSupplier = quote.supplierName.replace(/[\s./\\]+/g, '_');
  const ext = quote.file.type === 'excel' ? 'xlsx' : quote.file.type === 'word' ? 'docx' : quote.file.type === 'image' ? 'jpg' : 'pdf';
  const cleanFileName = quote.file.name.includes('.') ? quote.file.name : `${rfq.code}_${safeSupplier}_Cotizacion.${ext}`;

  return {
    id: `bk-quote-${quote.id}`,
    backupCode: `BK-${rfq.code}-COT-${quote.id.slice(-4)}`,
    rfqId: rfq.id,
    rfqCode: rfq.code,
    projectName: rfq.projectName,
    subfolderCategory: '02_cotizaciones',
    subfolderName: '02_Cotizaciones_Recibidas',
    fullDrivePath: `${rootPath}/02_Cotizaciones_Recibidas`,
    fileName: cleanFileName,
    fileType: quote.file.type,
    fileSize: quote.file.size || '720 KB',
    source: quote.submissionSource === 'portal_web' ? 'portal_proveedor' : 'ia_upload',
    supplierName: quote.supplierName,
    supplierTaxId: quote.supplierTaxId,
    amountNeto: quote.subtotal,
    amountTotal: quote.totalAmount,
    currency: quote.currency,
    integrityHash: generateIntegrityHash(`${quote.id}-${quote.supplierTaxId}-${quote.totalAmount}`),
    timestamp: quote.receivedAt || `${dateStr} ${timeStr}`,
    status: 'respaldado_en_nube',
    description: `Cotización ${quote.quoteNumber} ingresada por ${quote.supplierName} (${quote.isPartialQuote ? 'Parcial' : 'Completa'})`,
    driveUrl: quote.file.driveUrl || `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/02_cotizaciones`,
  };
}

/**
 * Creates an adjudication formal backup record when a quote is awarded
 */
export function createAdjudicationBackupRecord(
  quote: SupplierQuote,
  rfq: RFQ,
  reason: string = 'Adjudicación aprobada por mejor evaluación multicriterio costo vs plazo'
): ProcessBackupRecord[] {
  const rootPath = getRfqDriveRootPath(rfq);
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  const safeSupplier = quote.supplierName.replace(/[\s./\\]+/g, '_');

  return [
    {
      id: `bk-adj-${rfq.id}-${quote.id}`,
      backupCode: `BK-ADJ-${rfq.code}`,
      rfqId: rfq.id,
      rfqCode: rfq.code,
      projectName: rfq.projectName,
      subfolderCategory: '03_cuadro_comparativo',
      subfolderName: '03_Cuadro_Comparativo_y_Adjudicacion',
      fullDrivePath: `${rootPath}/03_Cuadro_Comparativo_y_Adjudicacion`,
      fileName: `Acta_Oficial_Adjudicacion_${rfq.code}_${safeSupplier}.pdf`,
      fileType: 'certificate',
      fileSize: '1.20 MB',
      source: 'adjudicacion_sistema',
      supplierName: quote.supplierName,
      supplierTaxId: quote.supplierTaxId,
      amountNeto: quote.subtotal,
      amountTotal: quote.totalAmount,
      currency: quote.currency,
      integrityHash: generateIntegrityHash(`adjudicacion-${rfq.code}-${quote.supplierTaxId}-${dateStr}`),
      timestamp: `${dateStr} ${timeStr}`,
      status: 'certificado',
      description: `Acta de Adjudicación Oficial para ${quote.supplierName}. Motivo: ${reason}`,
      driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/03_cuadro_comparativo`,
    },
    {
      id: `bk-matrix-${rfq.id}-${Date.now()}`,
      backupCode: `BK-MAT-${rfq.code}`,
      rfqId: rfq.id,
      rfqCode: rfq.code,
      projectName: rfq.projectName,
      subfolderCategory: '03_cuadro_comparativo',
      subfolderName: '03_Cuadro_Comparativo_y_Adjudicacion',
      fullDrivePath: `${rootPath}/03_Cuadro_Comparativo_y_Adjudicacion`,
      fileName: `Cuadro_Comparativo_Definitivo_${rfq.code}.xlsx`,
      fileType: 'excel',
      fileSize: '580 KB',
      source: 'exportacion_excel',
      integrityHash: generateIntegrityHash(`matrix-${rfq.code}-${dateStr}`),
      timestamp: `${dateStr} ${timeStr}`,
      status: 'respaldado_en_nube',
      description: `Matriz comparativa completa de ofertas y ranking multicriterio archivada en Drive`,
      driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/03_cuadro_comparativo`,
    },
  ];
}

/**
 * Builds the initial seed of process backups for initial mock RFQs & Quotes
 */
export function buildInitialProcessBackups(rfqs: RFQ[], quotes: SupplierQuote[]): ProcessBackupRecord[] {
  const records: ProcessBackupRecord[] = [];

  rfqs.forEach((rfq) => {
    // 1. Initial RFQ specs
    records.push(...createInitialRfqBackups(rfq));

    // 2. Quotes received for this RFQ
    const rfqQuotes = quotes.filter((q) => q.rfqId === rfq.id);
    rfqQuotes.forEach((q) => {
      records.push(createQuoteBackupRecord(q, rfq));
    });

    // 3. Existing adjudication / comparative sheet
    const rootPath = getRfqDriveRootPath(rfq);
    records.push({
      id: `bk-mat-init-${rfq.id}`,
      backupCode: `BK-${rfq.code}-MAT-01`,
      rfqId: rfq.id,
      rfqCode: rfq.code,
      projectName: rfq.projectName,
      subfolderCategory: '03_cuadro_comparativo',
      subfolderName: '03_Cuadro_Comparativo_y_Adjudicacion',
      fullDrivePath: `${rootPath}/03_Cuadro_Comparativo_y_Adjudicacion`,
      fileName: `Matriz_Comparativa_Oficial_${rfq.code}.xlsx`,
      fileType: 'excel',
      fileSize: '620 KB',
      source: 'exportacion_excel',
      integrityHash: generateIntegrityHash(`initial-mat-${rfq.code}`),
      timestamp: `${rfq.createdAt} 16:30`,
      status: 'sincronizado',
      description: `Matriz comparativa sincronizada en Google Drive con análisis de partidas y desvíos`,
      driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/03_cuadro_comparativo`,
    });

    // 4. Sample purchase order / guarantee backup
    records.push({
      id: `bk-oc-init-${rfq.id}`,
      backupCode: `BK-${rfq.code}-OC-01`,
      rfqId: rfq.id,
      rfqCode: rfq.code,
      projectName: rfq.projectName,
      subfolderCategory: '04_ordenes_y_respaldos',
      subfolderName: '04_Ordenes_de_Compra_y_Respaldos',
      fullDrivePath: `${rootPath}/04_Ordenes_de_Compra_y_Respaldos`,
      fileName: `Formato_OC_y_Garantia_Tecnica_${rfq.code}.pdf`,
      fileType: 'pdf',
      fileSize: '950 KB',
      source: 'generacion_rfq',
      integrityHash: generateIntegrityHash(`initial-oc-${rfq.code}`),
      timestamp: `${rfq.createdAt} 17:00`,
      status: 'certificado',
      description: `Plantilla de Orden de Compra y protocolo de recepción de garantías para la obra`,
      driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${rfq.code}/04_ordenes_y_respaldos`,
    });
  });

  return records;
}
