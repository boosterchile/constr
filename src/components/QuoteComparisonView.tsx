import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  FileSpreadsheet,
  Printer,
  Sparkles,
  Sliders,
  Trophy,
  Clock,
  DollarSign,
  Truck,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileText,
  FolderOpen,
  History,
  TrendingDown,
  TrendingUp,
  Download,
  Building,
  Calendar,
  Check
} from 'lucide-react';
import {
  RFQ,
  SupplierQuote,
  EvaluationWeights,
  HistoricalPrice,
  ConstructionCompanyUser,
  CompanySettings
} from '../types';
import {
  formatCurrency,
  formatDate,
  recalculateQuoteScores,
  getHistoricalBenchmark,
  exportComparisonToExcel
} from '../utils/calculations';
import { ProcurementWorkflowBar, WorkflowStep } from './ProcurementWorkflowBar';
import { Lock, ShieldAlert, UserCheck } from 'lucide-react';

interface QuoteComparisonViewProps {
  rfq: RFQ;
  quotes: SupplierQuote[];
  historicalPrices: HistoricalPrice[];
  currentUser?: ConstructionCompanyUser | null;
  companySettings?: CompanySettings;
  users?: ConstructionCompanyUser[];
  onBack: () => void;
  onUploadMore: () => void;
  onOpenDriveFolder: (path: string) => void;
  onAdjudicateQuote: (quoteId: string) => void;
  onNavigateWorkflowStep?: (step: WorkflowStep) => void;
  onSwitchUser?: (user: ConstructionCompanyUser) => void;
}

export const QuoteComparisonView: React.FC<QuoteComparisonViewProps> = ({
  rfq,
  quotes: initialQuotes,
  historicalPrices,
  currentUser,
  companySettings,
  users = [],
  onBack,
  onUploadMore,
  onOpenDriveFolder,
  onAdjudicateQuote,
  onNavigateWorkflowStep,
  onSwitchUser,
}) => {
  // Configurable Decision Weights (User can adjust Cost vs Lead Time importance!)
  const [weights, setWeights] = useState<EvaluationWeights>({
    costWeight: 50,
    timeWeight: 35,
    termsWeight: 15,
  });

  const [evaluatedQuotes, setEvaluatedQuotes] = useState<SupplierQuote[]>([]);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiReport, setAiReport] = useState<any | null>(null);
  const [selectedQuoteToAdjudicate, setSelectedQuoteToAdjudicate] = useState<SupplierQuote | null>(null);
  const [showUnauthorizedModal, setShowUnauthorizedModal] = useState(false);
  const [unauthorizedAttemptQuote, setUnauthorizedAttemptQuote] = useState<SupplierQuote | null>(null);
  const [adjudicationSuccess, setAdjudicationSuccess] = useState<string | null>(null);

  // Recalculate scores whenever weights or quotes change
  useEffect(() => {
    const updated = recalculateQuoteScores(initialQuotes, weights, rfq.targetDeliveryDays);
    setEvaluatedQuotes(updated);
  }, [initialQuotes, weights, rfq.targetDeliveryDays]);

  // Request Gemini Executive Recommendation
  const handleGenerateAIRecommendation = async () => {
    setIsGeneratingAI(true);
    try {
      const response = await fetch('/api/executive-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfq,
          quotes: evaluatedQuotes,
          weights,
        }),
      });

      const data = await response.json();
      if (data.success && data.analysis) {
        setAiReport(data.analysis);
      }
    } catch (err) {
      console.error('Error generating AI recommendation:', err);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAdjudicateClick = (q: SupplierQuote) => {
    if (currentUser && currentUser.canAwardContracts === false) {
      setUnauthorizedAttemptQuote(q);
      setShowUnauthorizedModal(true);
      return;
    }
    setSelectedQuoteToAdjudicate(q);
  };

  const confirmAdjudication = (quote: SupplierQuote) => {
    onAdjudicateQuote(quote.id);
    setSelectedQuoteToAdjudicate(null);
    setAdjudicationSuccess(quote.supplierName);
    setTimeout(() => setAdjudicationSuccess(null), 5000);
  };

  const minPrice = evaluatedQuotes.length > 0 ? Math.min(...evaluatedQuotes.map((q) => q.totalAmount)) : 0;
  const bestQuote = evaluatedQuotes.find((q) => q.scores?.isRecommended) || evaluatedQuotes[0];
  const partialQuotesCount = evaluatedQuotes.filter((q) => q.isPartialQuote).length;

  // Ranking sorted by global score descending
  const sortedQuotesByScore = [...evaluatedQuotes].sort((a, b) => b.scores.globalScore - a.scores.globalScore);

  return (
    <div className="space-y-6 pb-12">
      {/* 4-Step Procurement Workflow Bar */}
      <ProcurementWorkflowBar
        rfq={rfq}
        currentStep={4}
        onStepChange={(step) => {
          if (onNavigateWorkflowStep) {
            onNavigateWorkflowStep(step);
          } else if (step === 1 || step === 3) {
            onBack();
          }
        }}
        receivedQuotesCount={evaluatedQuotes.length}
        partialQuotesCount={partialQuotesCount}
      />

      {/* Top action bar */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Solicitudes</span>
          </button>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-200">
              {rfq.code}
            </span>
            <span className="text-xs uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              {rfq.category}
            </span>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              {rfq.title}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
            <Building className="w-3.5 h-3.5 text-slate-400" />
            <strong className="text-slate-700">{rfq.projectName}</strong>
            <span>•</span>
            <span>Plazo Meta de Obra: <strong className="text-slate-900">{rfq.targetDeliveryDays} días corridos</strong></span>
            <span>•</span>
            <span>Presupuesto Estimado: <strong className="text-slate-900">{formatCurrency(rfq.budgetEstimate, rfq.currency)}</strong></span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => exportComparisonToExcel(rfq, evaluatedQuotes)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-colors"
            title="Descargar planilla Excel (.xlsx) con cuadros y fórmulas"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel (.xlsx)</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Imprimir / PDF</span>
          </button>

          <button
            onClick={() => onOpenDriveFolder(rfq.driveFolderPath)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs border border-blue-200 transition-colors"
          >
            <FolderOpen className="w-4 h-4 text-blue-600" />
            <span>Carpeta Drive</span>
          </button>

          <button
            onClick={onUploadMore}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
          >
            <span>+ Agregar Cotización</span>
          </button>
        </div>
      </div>

      {/* Adjudication Success Alert */}
      {adjudicationSuccess && (
        <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-xl flex items-center justify-between text-emerald-900 animate-fadeIn">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-sm">¡Cotización Adjudicada con Éxito!</p>
              <p className="text-xs text-emerald-700">
                Se ha seleccionado a <strong>{adjudicationSuccess}</strong> para la obra {rfq.projectName}. La orden de compra ha sido pre-generada y archivada en Drive.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Decision Sliders: Cost vs Lead Time Weighting Control */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 rounded-xl border border-slate-700 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-white flex items-center gap-2">
                Ponderador de Decisión Multicriterio (Costo vs Plazo de Entrega)
              </h2>
              <p className="text-xs text-slate-400">
                Ajusta las prioridades de la obra en tiempo real para calibrar el algoritmo de adjudicación.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateAIRecommendation}
              disabled={isGeneratingAI}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs shadow-md transition-all hover:scale-[1.02]"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>{isGeneratingAI ? 'Generando dictamen IA...' : 'Dictamen Ejecutivo con IA'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-slate-700/80">
          {/* Slider 1: Costo */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                Importancia del Costo
              </span>
              <span className="font-mono text-emerald-400 font-bold">{weights.costWeight}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="80"
              step="5"
              value={weights.costWeight}
              onChange={(e) => setWeights({ ...weights, costWeight: Number(e.target.value) })}
              className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
            />
            <p className="text-[11px] text-slate-400">Prioriza el menor precio unitario y total neto.</p>
          </div>

          {/* Slider 2: Plazo de Entrega */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-amber-400" />
                Plazo de Entrega en Obra
              </span>
              <span className="font-mono text-amber-400 font-bold">{weights.timeWeight}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="70"
              step="5"
              value={weights.timeWeight}
              onChange={(e) => setWeights({ ...weights, timeWeight: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
            />
            <p className="text-[11px] text-slate-400">Penaliza ofertas que superen el plazo meta ({rfq.targetDeliveryDays}d).</p>
          </div>

          {/* Slider 3: Condiciones y Garantías */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                Pago a Crédito & Garantía
              </span>
              <span className="font-mono text-blue-400 font-bold">{weights.termsWeight}%</span>
            </div>
            <input
              type="range"
              min="5"
              max="40"
              step="5"
              value={weights.termsWeight}
              onChange={(e) => setWeights({ ...weights, termsWeight: Number(e.target.value) })}
              className="w-full accent-blue-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
            />
            <p className="text-[11px] text-slate-400">Premia 30-45-60 días contra factura sobre anticipos.</p>
          </div>
        </div>
      </div>

      {/* CUADRO CON LAS MEJORES OPCIONES (Resumen Ejecutivo Costo vs Plazo) */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/60">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Cuadro con las Mejores Opciones (Evaluación Costo vs Plazo)
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranking consolidado considerando precio neto, plazo de entrega a obra y cobertura de ítems.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2.5 py-1 rounded-md border border-slate-200">
            {sortedQuotesByScore.length} Proveedores Evaluados
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/70 text-slate-700 uppercase text-[10px] font-extrabold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 text-center w-16">Posición</th>
                <th className="py-3 px-3">Proveedor / RUT</th>
                <th className="py-3 px-3">Cobertura de Ítems</th>
                <th className="py-3 px-3 text-right">Monto Total Neto</th>
                <th className="py-3 px-3 text-right">Total Facturado (c/ IVA)</th>
                <th className="py-3 px-3">Plazo vs Meta</th>
                <th className="py-3 px-3 text-center">Score Global</th>
                <th className="py-3 px-3">Distintivo / Veredicto</th>
                <th className="py-3 px-4 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedQuotesByScore.map((q, idx) => {
                const isRank1 = idx === 0;
                const meetsDelivery = q.deliveryDays <= rfq.targetDeliveryDays;

                return (
                  <tr
                    key={q.id}
                    className={`transition-colors ${
                      isRank1 ? 'bg-amber-50/40 font-medium' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-black text-xs ${
                          isRank1
                            ? 'bg-amber-500 text-slate-950 shadow-xs'
                            : idx === 1
                            ? 'bg-slate-200 text-slate-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}°
                      </span>
                    </td>

                    {/* Supplier */}
                    <td className="py-3 px-3">
                      <span className="font-bold text-slate-900 block text-xs">
                        {q.supplierName}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {q.supplierTaxId} • {q.quoteNumber}
                      </span>
                    </td>

                    {/* Items Coverage */}
                    <td className="py-3 px-3">
                      {q.isPartialQuote ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                          <AlertTriangle className="w-3 h-3 text-amber-700" />
                          Parcial ({q.quotedItemsCount || q.items.filter(i => i.isQuoted !== false).length} de {rfq.itemsRequested.length})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Completa ({rfq.itemsRequested.length}/{rfq.itemsRequested.length})
                        </span>
                      )}
                    </td>

                    {/* Net Amount */}
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      {formatCurrency(q.subtotal, q.currency)}
                    </td>

                    {/* Gross Amount */}
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-950">
                      {formatCurrency(q.totalAmount, q.currency)}
                    </td>

                    {/* Delivery Days vs Target */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-bold font-mono text-xs ${
                            meetsDelivery ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {q.deliveryDays} días
                        </span>
                        <span className="text-[10px] text-slate-400">
                          (Meta: {rfq.targetDeliveryDays}d)
                        </span>
                      </div>
                    </td>

                    {/* Score */}
                    <td className="py-3 px-3 text-center">
                      <span className="font-mono font-black text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                        {q.scores.globalScore.toFixed(1)} / 100
                      </span>
                    </td>

                    {/* Badge */}
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          isRank1
                            ? 'bg-amber-100 text-amber-950 border border-amber-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {q.scores.badge || (isRank1 ? 'Mejor Balance Global' : 'Opción Válida')}
                      </span>
                    </td>

                    {/* Adjudicate Action */}
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleAdjudicateClick(q)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1 transition-all ${
                          currentUser?.canAwardContracts === false
                            ? 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-700 border border-slate-300'
                            : isRank1
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-xs'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                        title={
                          currentUser?.canAwardContracts === false
                            ? 'Sin facultad legal para adjudicar (Haz clic para ver usuarios autorizados)'
                            : 'Adjudicar contrato a este proveedor'
                        }
                      >
                        {currentUser?.canAwardContracts === false ? (
                          <>
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                            <span>Adjudicar (Restringido)</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Adjudicar</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Executive Report Panel (if generated) */}
      {aiReport && (
        <div className="bg-white border-2 border-amber-400/90 rounded-xl p-6 shadow-md animate-fadeIn space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base">
                  Dictamen Ejecutivo de Adquisiciones (Generado por IA Gemini)
                </h3>
                <p className="text-xs text-slate-500">
                  Evaluación multicriterio considerando la ruta crítica de la obra y análisis de dispersión de precios.
                </p>
              </div>
            </div>
            <span className="bg-amber-100 text-amber-900 text-xs font-extrabold px-3 py-1 rounded-full border border-amber-300">
              Ganador Sugerido: {aiReport.recommendedSupplier}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                Síntesis Ejecutiva
              </h4>
              <p className="text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                {aiReport.executiveSummary}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-blue-500" />
                Impacto en Plazo de Obra
              </h4>
              <p className="text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                {aiReport.timeAnalysis}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Análisis de Costo y Ahorros
              </h4>
              <p className="text-slate-600 bg-emerald-50/50 p-3 rounded-lg border border-emerald-200/60">
                {aiReport.costAnalysis}
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Consejos de Negociación y Alerta
              </h4>
              <div className="bg-amber-50 p-3 rounded-lg border border-amber-200/80 space-y-1">
                <p className="font-semibold text-amber-950">{aiReport.urgencyAlert}</p>
                {aiReport.negotiationTips?.map((tip: string, idx: number) => (
                  <p key={idx} className="text-amber-900/90 text-[11px] flex items-start gap-1.5">
                    <span>•</span>
                    <span>{tip}</span>
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Supplier Cards */}
      <div className="space-y-2">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-700">
          Comparativa de Ofertas Recibidas ({evaluatedQuotes.length} Proveedores)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {evaluatedQuotes.map((quote) => {
            const isWinner = quote.scores.isRecommended;
            const priceDiff = quote.totalAmount - minPrice;
            const priceDiffPct = minPrice > 0 ? ((priceDiff / minPrice) * 100).toFixed(1) : '0';
            const meetsLeadTime = quote.deliveryDays <= rfq.targetDeliveryDays;

            return (
              <div
                key={quote.id}
                className={`bg-white rounded-xl border transition-all flex flex-col justify-between relative ${
                  isWinner
                    ? 'border-2 border-amber-500 shadow-md ring-2 ring-amber-500/10'
                    : 'border-slate-200/90 shadow-xs hover:border-slate-300'
                }`}
              >
                {/* Winner Header Pill */}
                {isWinner && (
                  <div className="bg-amber-500 text-slate-950 px-4 py-1.5 font-extrabold text-xs flex items-center justify-between rounded-t-lg">
                    <div className="flex items-center gap-1.5">
                      <Trophy className="w-4 h-4" />
                      <span>RECOMENDADA: MEJOR BALANCE COSTO-PLAZO</span>
                    </div>
                    <span className="font-mono text-[11px] font-black">
                      Score: {quote.scores.globalScore}/100
                    </span>
                  </div>
                )}

                <div className="p-5 space-y-4 flex-1">
                  {/* Supplier identity */}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-black text-slate-900 text-base leading-tight">
                          {quote.supplierName}
                        </h3>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          RUT: {quote.supplierTaxId} • Folio: {quote.quoteNumber}
                        </p>
                      </div>

                      {quote.scores.badge && !isWinner && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 shrink-0">
                          {quote.scores.badge}
                        </span>
                      )}
                    </div>

                    {/* Expiration alert pill */}
                    <div className="mt-2.5">
                      {quote.daysRemaining <= 3 ? (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold animate-pulse">
                          <Clock className="w-3.5 h-3.5 text-rose-600" />
                          <span>¡Oferta vence en {quote.daysRemaining} días! ({formatDate(quote.validUntil)})</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Válido hasta {formatDate(quote.validUntil)} ({quote.daysRemaining} días)</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Primary Metrics: Price and Lead Time */}
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      <span className="text-[11px] font-medium text-slate-500 block">Total Cotizado</span>
                      <span className="text-base font-black text-slate-900 font-mono block mt-0.5">
                        {formatCurrency(quote.totalAmount, quote.currency)}
                      </span>
                      {priceDiff === 0 ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                          Menor precio
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-rose-600">
                          +{priceDiffPct}% (+{formatCurrency(priceDiff, quote.currency)})
                        </span>
                      )}
                    </div>

                    <div className={`p-2.5 rounded-lg border ${
                      meetsLeadTime
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}>
                      <span className="text-[11px] font-medium text-slate-600 block">Plazo de Entrega</span>
                      <span className={`text-base font-black font-mono block mt-0.5 ${
                        meetsLeadTime ? 'text-emerald-800' : 'text-amber-900'
                      }`}>
                        {quote.deliveryDays} días corridos
                      </span>
                      <span className="text-[10px] font-bold block">
                        {meetsLeadTime ? '✓ Cumple meta obra' : `⚠️ +${quote.deliveryDays - rfq.targetDeliveryDays}d sobre meta`}
                      </span>
                    </div>
                  </div>

                  {/* Score breakdown bars */}
                  <div className="space-y-1.5 bg-slate-50/70 p-3 rounded-lg border border-slate-100 text-xs">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Puntaje Costo:</span>
                      <strong className="font-mono text-slate-800">{quote.scores.costScore}/100</strong>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${quote.scores.costScore}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] pt-1">
                      <span className="text-slate-500">Puntaje Plazo:</span>
                      <strong className="font-mono text-slate-800">{quote.scores.timeScore}/100</strong>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full"
                        style={{ width: `${quote.scores.timeScore}%` }}
                      />
                    </div>
                  </div>

                  {/* Commercial Terms & Observations */}
                  <div className="space-y-1 text-xs text-slate-600 pt-1">
                    <p>
                      <strong className="text-slate-800">Entrega:</strong> {quote.deliveryCondition}
                    </p>
                    <p>
                      <strong className="text-slate-800">Forma de Pago:</strong> {quote.paymentTerms}
                    </p>
                    <p>
                      <strong className="text-slate-800">Garantía:</strong> {quote.warranty}
                    </p>
                    {quote.observations && (
                      <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded border border-slate-100 mt-2">
                        "{quote.observations}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer: Drive File & Adjudicate button */}
                <div className="p-4 bg-slate-50/90 border-t border-slate-100 rounded-b-xl space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1 truncate max-w-[200px]" title={quote.file.name}>
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{quote.file.name}</span>
                    </span>
                    <span className="uppercase text-[10px] font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {quote.file.type}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedQuoteToAdjudicate(quote)}
                    className={`w-full py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                      isWinner
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-xs'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Adjudicar a {quote.supplierName.split(' ')[0]}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Item-by-Item Comparison Matrix with Historical Benchmarks */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h2 className="font-black text-slate-900 text-base">
              Matriz Comparativa Ítem por Ítem & Precios Históricos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Desglose detallado de precios unitarios con referencia histórica de compras previas de la constructora.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 rounded">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Menor precio unitario
            </span>
            <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-1 rounded">
              <History className="w-3 h-3 text-slate-500" />
              Benchmark Histórico
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-3.5 pl-5 min-w-[220px]">Ítem / Especificación Técnica</th>
                <th className="p-3.5 text-center w-24">Cantidad</th>
                <th className="p-3.5 text-center w-20">Unidad</th>
                <th className="p-3.5 min-w-[150px] bg-slate-200/60 text-slate-800">
                  <div className="flex items-center gap-1">
                    <History className="w-3.5 h-3.5 text-slate-600" />
                    <span>Precio Histórico</span>
                  </div>
                </th>
                {evaluatedQuotes.map((q) => (
                  <th key={q.id} className="p-3.5 min-w-[170px] border-l border-slate-200">
                    <div className="font-extrabold text-slate-900">{q.supplierName}</div>
                    <div className="text-[10px] font-medium text-slate-500">
                      Plazo: {q.deliveryDays}d • {q.scores.isRecommended ? '⭐ Recomendada' : ''}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/70">
              {rfq.itemsRequested.map((reqItem, rowIdx) => {
                const historyBench = getHistoricalBenchmark(reqItem.description, historicalPrices);

                // Collect unit prices for this line
                const linePrices = evaluatedQuotes.map((q) => {
                  const match =
                    q.items.find(
                      (i) =>
                        i.description.toLowerCase().includes(reqItem.description.toLowerCase().slice(0, 10)) ||
                        reqItem.description.toLowerCase().includes(i.description.toLowerCase().slice(0, 10))
                    ) || q.items[rowIdx] || q.items[0];
                  return match ? match.unitPrice : 0;
                });

                const minUnit = Math.min(...linePrices.filter((p) => p > 0));

                return (
                  <tr key={reqItem.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 pl-5 font-semibold text-slate-900">
                      <div>{reqItem.description}</div>
                      {reqItem.estimatedUnitPrice && (
                        <div className="text-[11px] text-slate-400 font-normal">
                          Ppto Oficial: {formatCurrency(reqItem.estimatedUnitPrice, rfq.currency)} / {reqItem.unit}
                        </div>
                      )}
                    </td>

                    <td className="p-3.5 text-center font-mono font-bold text-slate-800">
                      {reqItem.quantity.toLocaleString('es-CL')}
                    </td>

                    <td className="p-3.5 text-center text-slate-500 font-medium">
                      {reqItem.unit}
                    </td>

                    {/* Historical price benchmark column */}
                    <td className="p-3.5 bg-slate-50/60 text-slate-700">
                      {historyBench.averagePrice > 0 ? (
                        <div>
                          <span className="font-mono font-bold text-slate-900">
                            {formatCurrency(historyBench.averagePrice, rfq.currency)}
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            Último: {formatDate(historyBench.lastPurchaseDate || '')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Sin registro</span>
                      )}
                    </td>

                    {/* Supplier Unit Prices */}
                    {evaluatedQuotes.map((q, qIdx) => {
                      const match =
                        q.items.find(
                          (i) =>
                            i.description.toLowerCase().includes(reqItem.description.toLowerCase().slice(0, 10)) ||
                            reqItem.description.toLowerCase().includes(i.description.toLowerCase().slice(0, 10))
                        ) || q.items[rowIdx] || q.items[0];

                      const unitP = match ? match.unitPrice : 0;
                      const totalP = match ? match.totalPrice : 0;
                      const isUnquoted = match?.isQuoted === false || unitP === 0;
                      const isCheapestLine = !isUnquoted && unitP === minUnit;

                      // Variance vs Historical
                      let diffHistPct = 0;
                      if (!isUnquoted && historyBench.averagePrice > 0 && unitP > 0) {
                        diffHistPct = Number((((unitP - historyBench.averagePrice) / historyBench.averagePrice) * 100).toFixed(1));
                      }

                      return (
                        <td
                          key={q.id}
                          className={`p-3.5 border-l border-slate-200 ${
                            isCheapestLine ? 'bg-emerald-50/40' : isUnquoted ? 'bg-slate-50/70' : ''
                          }`}
                        >
                          {isUnquoted ? (
                            <div className="p-1.5 rounded-md bg-amber-50 border border-amber-200/90 text-amber-900">
                              <span className="text-[10px] font-black flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                                No Cotizado
                              </span>
                              <span className="text-[10px] text-amber-800/90 block mt-0.5 leading-tight" title={match?.notQuotedReason}>
                                {match?.notQuotedReason || 'Sin stock de fábrica'}
                              </span>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between">
                                <span className={`font-mono font-bold text-sm ${
                                  isCheapestLine ? 'text-emerald-700' : 'text-slate-800'
                                }`}>
                                  {formatCurrency(unitP, q.currency)}
                                </span>
                                {isCheapestLine && (
                                  <span className="text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-1 rounded">
                                    Mín
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                                Subtotal: {formatCurrency(totalP, q.currency)}
                              </div>

                              {diffHistPct !== 0 && (
                                <div className="text-[10px] mt-0.5 flex items-center gap-1 font-semibold">
                                  {diffHistPct < 0 ? (
                                    <span className="text-emerald-600 flex items-center">
                                      <TrendingDown className="w-3 h-3" /> {Math.abs(diffHistPct)}% vs hist.
                                    </span>
                                  ) : (
                                    <span className="text-rose-600 flex items-center">
                                      <TrendingUp className="w-3 h-3" /> +{diffHistPct}% vs hist.
                                    </span>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Totals Breakdown Rows */}
              <tr className="bg-slate-100/90 font-bold border-t-2 border-slate-300 text-slate-800">
                <td className="p-3 pl-5" colSpan={4}>
                  Subtotal Neto Materiales
                </td>
                {evaluatedQuotes.map((q) => (
                  <td key={q.id} className="p-3 font-mono border-l border-slate-200">
                    {formatCurrency(q.subtotal, q.currency)}
                  </td>
                ))}
              </tr>

              <tr className="bg-slate-50 text-slate-600 text-[11px]">
                <td className="p-2.5 pl-5" colSpan={4}>
                  Flete / Transporte a Obra
                </td>
                {evaluatedQuotes.map((q) => (
                  <td key={q.id} className="p-2.5 font-mono border-l border-slate-200">
                    {q.shipping === 0 ? 'Incluido' : formatCurrency(q.shipping, q.currency)}
                  </td>
                ))}
              </tr>

              <tr className="bg-slate-50 text-slate-600 text-[11px]">
                <td className="p-2.5 pl-5" colSpan={4}>
                  Impuestos (IVA 19%)
                </td>
                {evaluatedQuotes.map((q) => (
                  <td key={q.id} className="p-2.5 font-mono border-l border-slate-200">
                    {formatCurrency(q.taxes, q.currency)}
                  </td>
                ))}
              </tr>

              <tr className="bg-slate-900 text-white font-extrabold text-sm border-t border-slate-900">
                <td className="p-4 pl-5" colSpan={4}>
                  TOTAL FINAL COTIZADO (Puesto en Obra)
                </td>
                {evaluatedQuotes.map((q) => (
                  <td key={q.id} className="p-4 font-mono border-l border-slate-800">
                    <span className="text-amber-400 text-base">
                      {formatCurrency(q.totalAmount, q.currency)}
                    </span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjudication Confirmation Dialog Modal */}
      {selectedQuoteToAdjudicate && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scaleUp">
            <div className="flex items-center gap-3 text-slate-900 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Confirmar Adjudicación de Cotización
                </h3>
                <p className="text-xs text-slate-500">
                  {rfq.projectName} • {rfq.code}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Proveedor Seleccionado:</span>
                <strong className="text-slate-900">{selectedQuoteToAdjudicate.supplierName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Monto Total a Comprometer:</span>
                <strong className="font-mono text-emerald-700 text-sm">
                  {formatCurrency(selectedQuoteToAdjudicate.totalAmount, selectedQuoteToAdjudicate.currency)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plazo de Entrega en Obra:</span>
                <strong>{selectedQuoteToAdjudicate.deliveryDays} días corridos</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Condición de Pago:</span>
                <span>{selectedQuoteToAdjudicate.paymentTerms}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Carpeta Drive:</span>
                <span className="text-slate-700 truncate max-w-[200px]">{rfq.driveFolderPath}</span>
              </div>
            </div>

            {/* Corporate Authorization and Limits Badge */}
            {currentUser && (
              <div className="space-y-2">
                <div className="bg-emerald-50/80 p-3 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Autorización de Adjudicación Verificada:</span>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      Firmante autorizado: <strong>{currentUser.name}</strong> ({currentUser.roleLabel}).
                      {currentUser.approvalLimitClp && currentUser.approvalLimitClp > 0
                        ? ` Límite legal por operación: ${formatCurrency(currentUser.approvalLimitClp, 'CLP')}`
                        : ' Atribución general sin tope fijado.'}
                    </p>
                  </div>
                </div>

                {currentUser.approvalLimitClp &&
                  selectedQuoteToAdjudicate.totalAmount > currentUser.approvalLimitClp && (
                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-300 text-xs text-amber-900 flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-amber-950">Alerta de Límite Delegado (Requiere Firma de Gerencia):</span>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          El total de esta oferta ({formatCurrency(selectedQuoteToAdjudicate.totalAmount, selectedQuoteToAdjudicate.currency)}) supera tu límite individual de {formatCurrency(currentUser.approvalLimitClp, 'CLP')}. Al confirmar, se emitirá el Acta con visado preliminar y requerirá refrendo de Gerencia de Operaciones.
                        </p>
                      </div>
                    </div>
                  )}
              </div>
            )}

            <p className="text-xs text-slate-500">
              Al confirmar, la solicitud pasará a estado <strong>Adjudicada</strong>, se notificará al departamento de finanzas para emisión de la Orden de Compra y se sincronizará el acta en Google Drive.
            </p>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedQuoteToAdjudicate(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => confirmAdjudication(selectedQuoteToAdjudicate)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-xs"
              >
                Confirmar y Emitir Adjudicación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Advertencia de Usuario No Facultado */}
      {showUnauthorizedModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-scaleUp">
            <div className="flex items-center gap-3 text-slate-900 pb-3 border-b border-rose-100">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                  Permiso Restringido: Sin Atribución para Adjudicar
                </h3>
                <p className="text-xs text-rose-600 font-bold mt-0.5">
                  Gobernanza y Control Financiero de {companySettings?.companyName || 'Constructora Piloto SpA'}
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs text-slate-600">
              <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200 text-rose-900 leading-relaxed">
                Tu perfil actual (<strong>{currentUser?.name || 'Usuario'}</strong> • <span className="font-semibold">{currentUser?.roleLabel || 'Revisor Técnico'}</span>) está facultado exclusivamente para <strong>cotizar, subir ofertas y revisar matrices técnicas</strong>, pero <strong>no tiene atribución legal para adjudicar contratos</strong> ni comprometer fondos de la empresa.
              </div>

              {unauthorizedAttemptQuote && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Oferta que intentabas adjudicar:</span>
                    <strong className="text-slate-900">{unauthorizedAttemptQuote.supplierName}</strong>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {formatCurrency(unauthorizedAttemptQuote.totalAmount, unauthorizedAttemptQuote.currency)}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
                  Usuarios Facultados en la Empresa para Adjudicar:
                </span>
                <div className="space-y-2">
                  {users
                    .filter((u) => u.canAwardContracts)
                    .map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-slate-900">{u.name}</span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                              Autorizado
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            {u.roleLabel} • {u.department || 'Operaciones'}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            Tope: {u.approvalLimitClp ? formatCurrency(u.approvalLimitClp, 'CLP') : 'Ilimitado'}
                          </span>
                        </div>
                        {onSwitchUser && (
                          <button
                            type="button"
                            onClick={() => {
                              onSwitchUser(u);
                              setShowUnauthorizedModal(false);
                              if (unauthorizedAttemptQuote) {
                                setSelectedQuoteToAdjudicate(unauthorizedAttemptQuote);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0 shadow-xs transition-transform hover:scale-105"
                          >
                            Actuar como {u.name.split(' ')[1] || u.name.split(' ')[0]}
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowUnauthorizedModal(false);
                  setUnauthorizedAttemptQuote(null);
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                Comprendido, Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
