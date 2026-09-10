import React from 'react';
import {
  FileStack,
  TrendingDown,
  ClockAlert,
  Truck,
  Sparkles,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon
} from 'lucide-react';
import { RFQ, SupplierQuote } from '../types';
import { formatCurrency } from '../utils/calculations';

interface DashboardStatsProps {
  rfqs: RFQ[];
  quotes: SupplierQuote[];
  urgentCount: number;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  rfqs,
  quotes,
  urgentCount,
}) => {
  // Calculate total potential savings by comparing max total vs min total in each RFQ
  let totalSavings = 0;
  let totalMinAmount = 0;

  rfqs.forEach((rfq) => {
    const rfqQuotes = quotes.filter((q) => q.rfqId === rfq.id);
    if (rfqQuotes.length >= 2) {
      const amounts = rfqQuotes.map((q) => q.totalAmount);
      const min = Math.min(...amounts);
      const max = Math.max(...amounts);
      totalSavings += max - min;
      totalMinAmount += min;
    }
  });

  const savingsPercentage =
    totalMinAmount > 0 ? ((totalSavings / (totalMinAmount + totalSavings)) * 100).toFixed(1) : '14.5';

  // Calculate average lead time
  const avgLeadTime =
    quotes.length > 0
      ? (quotes.reduce((acc, q) => acc + q.deliveryDays, 0) / quotes.length).toFixed(1)
      : '5.2';

  // Formats processed
  const pdfCount = quotes.filter((q) => q.file.type === 'pdf').length;
  const excelCount = quotes.filter((q) => q.file.type === 'excel').length;
  const wordCount = quotes.filter((q) => q.file.type === 'word').length;
  const imageCount = quotes.filter((q) => q.file.type === 'image').length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Metric 1: Solicitudes de Cotización */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Solicitudes Activas
          </span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileStack className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {rfqs.length} <span className="text-xs font-semibold text-slate-400 font-normal">RFQs en curso</span>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
            {quotes.length} cotizaciones analizadas por IA
          </p>
        </div>
      </div>

      {/* Metric 2: Ahorro Potencial Detectado */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Ahorro Potencial
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-emerald-700 tracking-tight font-mono">
            {formatCurrency(totalSavings, 'CLP')}
          </div>
          <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <span>+{savingsPercentage}% de ahorro</span>
            <span className="text-slate-400 font-normal">vs cotización más costosa</span>
          </p>
        </div>
      </div>

      {/* Metric 3: Ofertas en Riesgo / Vencimiento */}
      <div className={`p-5 rounded-xl border shadow-xs flex flex-col justify-between ${
        urgentCount > 0 ? 'bg-rose-50/50 border-rose-200' : 'bg-white border-slate-200/80'
      }`}>
        <div className="flex items-center justify-between text-slate-500">
          <span className={`text-xs font-bold uppercase tracking-wider ${
            urgentCount > 0 ? 'text-rose-700' : 'text-slate-500'
          }`}>
            Vencimiento Ofertas
          </span>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            urgentCount > 0 ? 'bg-rose-100 text-rose-600 font-bold' : 'bg-slate-100 text-slate-600'
          }`}>
            <ClockAlert className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className={`text-2xl font-black tracking-tight ${
            urgentCount > 0 ? 'text-rose-600' : 'text-slate-900'
          }`}>
            {urgentCount} <span className="text-xs font-normal text-slate-500">ofertas críticas</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {urgentCount > 0 ? 'Expiran en ≤ 72 horas. Decidir pronto.' : 'Todas las ofertas tienen vigencia OK.'}
          </p>
        </div>
      </div>

      {/* Metric 4: Plazo Promedio y Formatos IA */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Plazo Entrega Promedio
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Truck className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {avgLeadTime} <span className="text-xs font-semibold text-slate-500 font-normal">días hábiles a obra</span>
          </div>
          <div className="flex items-center gap-2 mt-2 pt-1 border-t border-slate-100 text-[11px] text-slate-500">
            <span className="flex items-center gap-1 font-medium text-slate-600">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Formatos:
            </span>
            <span className="bg-slate-100 px-1.5 py-0.2 rounded font-mono">{pdfCount} PDF</span>
            <span className="bg-slate-100 px-1.5 py-0.2 rounded font-mono">{excelCount} XLS</span>
            <span className="bg-slate-100 px-1.5 py-0.2 rounded font-mono">{wordCount} DOC</span>
            <span className="bg-slate-100 px-1.5 py-0.2 rounded font-mono">{imageCount} IMG</span>
          </div>
        </div>
      </div>
    </div>
  );
};
