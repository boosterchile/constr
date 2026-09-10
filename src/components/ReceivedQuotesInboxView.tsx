import React, { useState } from 'react';
import {
  Inbox,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Upload,
  Mail,
  ArrowRight,
  Sparkles,
  Calendar,
  Clock,
  Building,
  ShieldCheck,
  FolderOpen,
  Filter,
  DollarSign,
  Truck,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { RFQ, SupplierQuote, ConstructionProject } from '../types';
import { formatCurrency, formatDate } from '../utils/calculations';

interface ReceivedQuotesInboxViewProps {
  rfq: RFQ;
  quotes: SupplierQuote[];
  projects: ConstructionProject[];
  onSelectRFQForComparison: (rfqId: string) => void;
  onOpenUploadModal: (rfqId: string) => void;
  onOpenInvitationModal: (rfq: RFQ) => void;
  onOpenDriveFolder: (drivePath: string) => void;
}

export const ReceivedQuotesInboxView: React.FC<ReceivedQuotesInboxViewProps> = ({
  rfq,
  quotes,
  projects,
  onSelectRFQForComparison,
  onOpenUploadModal,
  onOpenInvitationModal,
  onOpenDriveFolder,
}) => {
  const [filterCoverage, setFilterCoverage] = useState<'all' | 'completa' | 'parcial'>('all');

  // Quotes strictly for this RFQ
  const rfqQuotes = quotes.filter((q) => q.rfqId === rfq.id);

  // Partial quotes detection (e.g. 4 of 5 items)
  const totalItemsCount = rfq.itemsRequested.length;

  const enrichedQuotes = rfqQuotes.map((q) => {
    // Count how many items were actually quoted
    const quotedItems = q.items.filter((it) => it.isQuoted !== false && it.unitPrice > 0);
    const isPartial = quotedItems.length < totalItemsCount;
    const missingItems = rfq.itemsRequested.filter(
      (req) => !q.items.some((it) => it.matchedRequestedItemId === req.id && it.isQuoted !== false && it.unitPrice > 0)
    );

    return {
      ...q,
      quotedCount: quotedItems.length,
      isPartial,
      missingItems,
    };
  });

  const filteredQuotes = enrichedQuotes.filter((q) => {
    if (filterCoverage === 'completa') return !q.isPartial;
    if (filterCoverage === 'parcial') return q.isPartial;
    return true;
  });

  const completeCount = enrichedQuotes.filter((q) => !q.isPartial).length;
  const partialCount = enrichedQuotes.filter((q) => q.isPartial).length;

  const lowestPrice = enrichedQuotes.length > 0
    ? Math.min(...enrichedQuotes.map((q) => q.subtotal))
    : 0;

  return (
    <div className="space-y-5">
      {/* Header Info Banner for current RFQ */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 font-mono font-black text-xs">
                {rfq.code}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold">
                Obra: {rfq.projectName}
              </span>
              <span className="text-xs text-slate-500">
                • Categoría: <strong className="capitalize text-slate-700">{rfq.category}</strong>
              </span>
            </div>
            <h1 className="text-lg font-black text-slate-900">
              Bandeja de Registro de Cotizaciones Recibidas
            </h1>
            <p className="text-xs text-slate-500">
              Revise las ofertas enviadas por los proveedores vía portal externo o procesadas por OCR/IA antes de ejecutar la matriz comparativa.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              onClick={() => onOpenInvitationModal(rfq)}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              <Mail className="w-4 h-4 text-amber-600" />
              <span>Invitar Proveedores (Paso 2)</span>
            </button>

            <button
              onClick={() => onOpenUploadModal(rfq.id)}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Subir Cotización (IA)</span>
            </button>
          </div>
        </div>

        {/* Quick KPI stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 mt-4 border-t border-slate-100 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-slate-500 block text-[11px]">Total Cotizaciones Recibidas:</span>
            <span className="text-base font-black text-slate-900">{enrichedQuotes.length} propuestas</span>
          </div>

          <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100">
            <span className="text-emerald-700 block text-[11px]">Cotizaciones Completas (100%):</span>
            <span className="text-base font-black text-emerald-800">{completeCount} ofertas ({totalItemsCount}/{totalItemsCount} ítems)</span>
          </div>

          <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-100">
            <span className="text-amber-800 block text-[11px]">Cotizaciones Parciales:</span>
            <span className="text-base font-black text-amber-900">
              {partialCount} {partialCount === 1 ? 'oferta' : 'ofertas'} (ej. 4 de 5)
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-100">
            <span className="text-blue-700 block text-[11px]">Mejor Precio Neto Registrado:</span>
            <span className="text-base font-black text-blue-900 font-mono">
              {lowestPrice > 0 ? formatCurrency(lowestPrice, rfq.currency) : 'Sin datos'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Table Filters & CTA */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">Filtrar por cobertura:</span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              <button
                onClick={() => setFilterCoverage('all')}
                className={`px-2.5 py-1 rounded-md font-semibold ${
                  filterCoverage === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas ({enrichedQuotes.length})
              </button>
              <button
                onClick={() => setFilterCoverage('completa')}
                className={`px-2.5 py-1 rounded-md font-semibold ${
                  filterCoverage === 'completa'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Completas ({completeCount})
              </button>
              <button
                onClick={() => setFilterCoverage('parcial')}
                className={`px-2.5 py-1 rounded-md font-semibold ${
                  filterCoverage === 'parcial'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Parciales ({partialCount})
              </button>
            </div>
          </div>

          {/* Proceed to Comparison Matrix CTA */}
          <button
            onClick={() => onSelectRFQForComparison(rfq.id)}
            disabled={enrichedQuotes.length === 0}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Ejecutar Matriz Comparativa & Decisión (Paso 4)</span>
            <ArrowRight className="w-4 h-4 text-slate-950" />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-700 uppercase text-[10px] font-extrabold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Proveedor / RUT</th>
                <th className="py-3 px-3">Vía Recepción</th>
                <th className="py-3 px-3">Cobertura de Ítems</th>
                <th className="py-3 px-3">Modo Tributario</th>
                <th className="py-3 px-3 text-right">Monto Neto</th>
                <th className="py-3 px-3 text-right">Total Facturado (c/ IVA)</th>
                <th className="py-3 px-3">Plazo Obra</th>
                <th className="py-3 px-3">Vigencia</th>
                <th className="py-3 px-3 text-center">Respaldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 text-xs">
                    No se han registrado cotizaciones para este filtro.
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((q) => {
                  const leadTimeOk = q.deliveryDays <= rfq.targetDeliveryDays;
                  const isUrgent = q.daysRemaining <= 3;

                  return (
                    <tr key={q.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Supplier */}
                      <td className="py-3 px-4">
                        <div>
                          <span className="font-bold text-slate-900 block text-xs">
                            {q.supplierName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {q.supplierTaxId} • {q.quoteNumber}
                          </span>
                        </div>
                      </td>

                      {/* Source */}
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {q.submissionSource === 'portal_web' ? (
                            <>
                              <ExternalLink className="w-3 h-3 text-blue-600" />
                              Portal Proveedor
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              Extracción IA
                            </>
                          )}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          {q.receivedAt || q.date || 'Reciente'}
                        </span>
                      </td>

                      {/* Coverage (Partial vs Full) */}
                      <td className="py-3 px-3">
                        {q.isPartial ? (
                          <div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                              <AlertTriangle className="w-3 h-3 text-amber-700" />
                              Parcial ({q.quotedCount} de {totalItemsCount} ítems)
                            </span>
                            {q.missingItems && q.missingItems.length > 0 && (
                              <span className="block text-[10px] text-amber-800/90 mt-0.5 font-medium truncate max-w-[170px]" title={q.missingItems[0].description}>
                                Falta: {q.missingItems[0].description}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Completa ({totalItemsCount}/{totalItemsCount} ítems)
                            </span>
                            <span className="block text-[10px] text-slate-500 mt-0.5">
                              100% de productos
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Tax Mode */}
                      <td className="py-3 px-3">
                        <span className="inline-block text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/80">
                          {q.priceInputMode === 'bruto' ? 'Ingresado en BRUTO' : 'Ingresado en NETO'}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          IVA 19% verificado
                        </span>
                      </td>

                      {/* Net Amount */}
                      <td className="py-3 px-3 text-right">
                        <span className="font-mono font-bold text-slate-900 text-xs">
                          {formatCurrency(q.subtotal, q.currency)}
                        </span>
                        {q.shipping > 0 && (
                          <span className="block text-[10px] text-slate-500">
                            + {formatCurrency(q.shipping, q.currency)} flete
                          </span>
                        )}
                      </td>

                      {/* Total Gross Amount */}
                      <td className="py-3 px-3 text-right">
                        <span className="font-mono font-black text-slate-950 text-xs">
                          {formatCurrency(q.totalAmount, q.currency)}
                        </span>
                        <span className="block text-[10px] text-slate-500">
                          IVA: {formatCurrency(q.taxes, q.currency)}
                        </span>
                      </td>

                      {/* Delivery Lead Time */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 font-bold text-xs ${
                            leadTimeOk ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          <Truck className="w-3.5 h-3.5" />
                          {q.deliveryDays} días
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          Meta: {rfq.targetDeliveryDays}d
                        </span>
                      </td>

                      {/* Validity */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            isUrgent
                              ? 'bg-rose-100 text-rose-800 animate-pulse'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {q.daysRemaining <= 0 ? 'Vence hoy' : `${q.daysRemaining} días`}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          Hasta {q.validUntil}
                        </span>
                      </td>

                      {/* Drive File */}
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => onOpenDriveFolder(q.file.drivePath || rfq.driveFolderPath)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          title={`Ver archivo de cotización en Drive: ${q.file.name}`}
                        >
                          <FolderOpen className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Guidance */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Todas las cotizaciones registradas quedan respaldadas en la carpeta oficial de Google Drive de la obra.
            </span>
          </div>
          <button
            onClick={() => onSelectRFQForComparison(rfq.id)}
            className="font-bold text-slate-900 hover:text-amber-600 flex items-center gap-1"
          >
            <span>Ir a la Matriz Comparativa (Paso 4)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
