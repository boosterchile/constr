import React, { useState } from 'react';
import { AlertTriangle, Clock, ArrowRight, X, ShieldAlert } from 'lucide-react';
import { SupplierQuote, RFQ } from '../types';
import { formatCurrency } from '../utils/calculations';

interface AlertBannerProps {
  urgentQuotes: SupplierQuote[];
  rfqs: RFQ[];
  onSelectRFQ: (rfqId: string) => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({
  urgentQuotes,
  rfqs,
  onSelectRFQ,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || urgentQuotes.length === 0) return null;

  return (
    <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500 text-slate-950 font-bold shrink-0 mt-0.5 sm:mt-0 shadow-sm">
            <AlertTriangle className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded">
                Alerta de Vencimiento de Ofertas
              </span>
              <span className="text-xs font-bold text-amber-950">
                {urgentQuotes.length} {urgentQuotes.length === 1 ? 'cotización vence' : 'cotizaciones vencen'} en las próximas 72 horas
              </span>
            </div>
            <p className="text-xs text-amber-900/80 mt-0.5">
              En materiales de construcción (hormigón y acero), los proveedores congelan precios por plazos breves. Toma la decisión antes de que expire el valor cotizado.
            </p>
          </div>
        </div>

        {/* Quick pills of expiring quotes */}
        <div className="flex items-center gap-2 flex-wrap">
          {urgentQuotes.slice(0, 2).map((quote) => {
            const rfq = rfqs.find((r) => r.id === quote.rfqId);
            return (
              <button
                key={quote.id}
                onClick={() => onSelectRFQ(quote.rfqId)}
                className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-white border border-amber-300/80 text-slate-800 text-xs font-medium hover:bg-amber-50 transition-colors shadow-xs group"
              >
                <Clock className="w-3.5 h-3.5 text-rose-600" />
                <span className="font-semibold text-slate-900">{quote.supplierName}</span>
                <span className="text-rose-700 font-bold bg-rose-50 px-1.5 py-0.5 rounded text-[11px]">
                  {quote.daysRemaining <= 0 ? 'Vence HOY' : `${quote.daysRemaining}d restantes`}
                </span>
                <span className="text-slate-500 hidden lg:inline">
                  {formatCurrency(quote.totalAmount, quote.currency)}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-600 group-hover:translate-x-0.5 transition-transform" />
              </button>
            );
          })}

          <button
            onClick={() => setDismissed(true)}
            className="p-1 rounded-md text-amber-800 hover:text-amber-950 hover:bg-amber-200/50 transition-colors ml-auto md:ml-0"
            title="Descartar aviso temporalmente"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
