import React, { useState } from 'react';
import {
  Search,
  Filter,
  ArrowRight,
  Folder,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Plus,
  Sparkles,
  TrendingDown,
  Building,
  Mail,
  Inbox
} from 'lucide-react';
import { RFQ, SupplierQuote, RFQCategory } from '../types';
import { formatCurrency } from '../utils/calculations';

interface RFQListViewProps {
  rfqs: RFQ[];
  quotes: SupplierQuote[];
  onSelectRFQ: (rfqId: string) => void;
  onUploadForRFQ: (rfq: RFQ) => void;
  onOpenNewRFQ: () => void;
  onOpenDriveFolder: (drivePath: string) => void;
  onInviteSuppliers?: (rfq: RFQ) => void;
  onViewInbox?: (rfqId: string) => void;
}

export const RFQListView: React.FC<RFQListViewProps> = ({
  rfqs,
  quotes,
  onSelectRFQ,
  onUploadForRFQ,
  onOpenNewRFQ,
  onOpenDriveFolder,
  onInviteSuppliers,
  onViewInbox,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Filter RFQs
  const filteredRFQs = rfqs.filter((rfq) => {
    const matchesSearch =
      rfq.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rfq.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rfq.projectName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === 'all' || rfq.category === selectedCategory;

    const matchesStatus =
      selectedStatus === 'all' || rfq.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-4">
      {/* Header with Search and Filter bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por código, material, servicio u obra..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer pr-2 text-xs"
            >
              <option value="all">Todas las Categorías</option>
              <option value="materiales">Materiales</option>
              <option value="maquinaria">Maquinaria y Equipos</option>
              <option value="subcontratos">Subcontratos</option>
              <option value="servicios">Servicios</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer pr-2 text-xs"
            >
              <option value="all">Todos los Estados</option>
              <option value="en_evaluacion">En Evaluación</option>
              <option value="abierta">Abierta</option>
              <option value="adjudicada">Adjudicada</option>
            </select>
          </div>

          <button
            onClick={onOpenNewRFQ}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva Solicitud</span>
          </button>
        </div>
      </div>

      {/* RFQ Cards Grid */}
      <div className="grid grid-cols-1 gap-4">
        {filteredRFQs.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
            <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">No se encontraron solicitudes</p>
            <p className="text-xs text-slate-400 mt-1">Prueba cambiando los filtros o crea una nueva solicitud.</p>
          </div>
        ) : (
          filteredRFQs.map((rfq) => {
            const rfqQuotes = quotes.filter((q) => q.rfqId === rfq.id);
            const urgentQuotesInRFQ = rfqQuotes.filter((q) => q.daysRemaining <= 3);
            const bestQuote = rfqQuotes.find((q) => q.scores?.isRecommended) || rfqQuotes[0];

            const prices = rfqQuotes.map((q) => q.totalAmount);
            const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
            const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

            const fastestDelivery =
              rfqQuotes.length > 0 ? Math.min(...rfqQuotes.map((q) => q.deliveryDays)) : null;

            return (
              <div
                key={rfq.id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 group"
              >
                {/* Left info column */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded border border-slate-200">
                      {rfq.code}
                    </span>

                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        rfq.category === 'materiales'
                          ? 'bg-amber-100 text-amber-800'
                          : rfq.category === 'maquinaria'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {rfq.category}
                    </span>

                    {rfq.priority === 'critica' && (
                      <span className="text-[11px] font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full border border-rose-200 animate-pulse">
                        Prioridad Crítica de Obra
                      </span>
                    )}

                    {urgentQuotesInRFQ.length > 0 && (
                      <span className="text-[11px] font-bold bg-amber-500/20 text-amber-900 border border-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3 text-rose-600" />
                        {urgentQuotesInRFQ.length} oferta(s) por vencer
                      </span>
                    )}
                  </div>

                  <div>
                    <h3
                      onClick={() => onSelectRFQ(rfq.id)}
                      className="text-base font-extrabold text-slate-900 group-hover:text-amber-600 transition-colors cursor-pointer"
                    >
                      {rfq.title}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-medium text-slate-700">{rfq.projectName}</span>
                      <span>•</span>
                      <span>Plazo meta obra: <strong className="text-slate-800">{rfq.targetDeliveryDays} días</strong></span>
                    </p>
                  </div>

                  {rfq.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {rfq.description}
                    </p>
                  )}

                  {/* Requested Items preview pills */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[11px] font-semibold text-slate-400">Requerido:</span>
                    {rfq.itemsRequested.map((item) => (
                      <span
                        key={item.id}
                        className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium"
                      >
                        {item.quantity} {item.unit} {item.description.split(' ')[0]} {item.description.split(' ')[1] || ''}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Middle info column: Comparative summary */}
                <div className="lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Cotizaciones recibidas:</span>
                    <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-full">
                      {rfqQuotes.length} proveedores
                    </span>
                  </div>

                  {rfqQuotes.length > 0 ? (
                    <>
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Rango de Ofertas:</span>
                          <span className="font-mono font-bold text-slate-900">
                            {formatCurrency(minPrice, rfq.currency)} - {formatCurrency(maxPrice, rfq.currency)}
                          </span>
                        </div>
                        {fastestDelivery !== null && (
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-500">Entrega más veloz:</span>
                            <span className="font-semibold text-emerald-700">
                              ⚡ {fastestDelivery} días corridos
                            </span>
                          </div>
                        )}
                      </div>

                      {bestQuote && (
                        <div className="flex items-center justify-between text-xs bg-amber-500/10 border border-amber-500/30 p-2 rounded-lg">
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            <span className="font-semibold text-amber-950 text-[11px]">
                              Recomendación IA:
                            </span>
                          </div>
                          <span className="font-bold text-amber-900 text-xs">
                            {bestQuote.supplierName}
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-3 bg-amber-50 rounded-lg text-xs text-amber-800 border border-amber-200/70">
                      Sin cotizaciones cargadas aún. Sube archivos o comparte el formulario con proveedores.
                    </div>
                  )}

                  {/* Drive Folder Link */}
                  <button
                    onClick={() => onOpenDriveFolder(rfq.driveFolderPath)}
                    className="w-full flex items-center justify-between text-[11px] text-slate-500 hover:text-amber-700 hover:bg-slate-50 px-2 py-1.5 rounded transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{rfq.driveFolderPath.split('/').slice(-2).join('/')}</span>
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0 ml-1">Ver Drive</span>
                  </button>
                </div>

                {/* Right action column */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-2 shrink-0 min-w-[200px]">
                  <button
                    onClick={() => onSelectRFQ(rfq.id)}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors shadow-xs"
                    title="Abrir Matriz Comparativa (Paso 4)"
                  >
                    <span>Analizar & Comparar</span>
                    <ArrowRight className="w-4 h-4 text-amber-400" />
                  </button>

                  <div className="grid grid-cols-2 gap-1.5">
                    {onInviteSuppliers && (
                      <button
                        onClick={() => onInviteSuppliers(rfq)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold text-xs border border-blue-200 transition-colors"
                        title="Enviar correo o copiar link de cotización al proveedor (Paso 2)"
                      >
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                        <span>Invitar</span>
                      </button>
                    )}

                    {onViewInbox && (
                      <button
                        onClick={() => onViewInbox(rfq.id)}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs border border-slate-200 transition-colors"
                        title="Revisar cotizaciones recibidas para esta obra (Paso 3)"
                      >
                        <Inbox className="w-3.5 h-3.5 text-slate-600" />
                        <span>Bandeja ({rfqQuotes.length})</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => onUploadForRFQ(rfq)}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs border border-amber-200/80 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-600" />
                    <span>+ Subir Cotización (IA)</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
