import React from 'react';
import {
  FileText,
  MailCheck,
  Inbox,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { RFQ } from '../types';

export type WorkflowStep = 1 | 2 | 3 | 4;

interface ProcurementWorkflowBarProps {
  rfq: RFQ;
  currentStep: WorkflowStep;
  onStepChange: (step: WorkflowStep) => void;
  receivedQuotesCount: number;
  partialQuotesCount: number;
}

export const ProcurementWorkflowBar: React.FC<ProcurementWorkflowBarProps> = ({
  rfq,
  currentStep,
  onStepChange,
  receivedQuotesCount,
  partialQuotesCount,
}) => {
  const steps = [
    {
      stepNumber: 1 as WorkflowStep,
      title: 'Paso 1: Solicitud (RFQ)',
      subtitle: `${rfq.code} • ${rfq.itemsRequested.length} ítems`,
      icon: FileText,
      status: 'completed',
    },
    {
      stepNumber: 2 as WorkflowStep,
      title: 'Paso 2: Invitación a Proveedores',
      subtitle: `${rfq.invitationsSent?.length || 3} invitados • Link generado`,
      icon: MailCheck,
      status: rfq.invitationsSent && rfq.invitationsSent.length > 0 ? 'completed' : 'active',
    },
    {
      stepNumber: 3 as WorkflowStep,
      title: 'Paso 3: Registro de Cotizaciones',
      subtitle: `${receivedQuotesCount} recibidas ${partialQuotesCount > 0 ? `(${partialQuotesCount} parcial)` : ''}`,
      icon: Inbox,
      badge: receivedQuotesCount > 0 ? `${receivedQuotesCount}` : undefined,
      status: receivedQuotesCount > 0 ? 'completed' : 'pending',
    },
    {
      stepNumber: 4 as WorkflowStep,
      title: 'Paso 4: Matriz & Cuadro Decisión',
      subtitle: 'Multicriterio + Histórico + Adjudicación',
      icon: BarChart3,
      status: receivedQuotesCount >= 2 ? 'ready' : 'pending',
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-xs mb-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300/80 text-amber-900 font-mono font-bold text-xs">
            {rfq.code}
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900 leading-snug">
              Secuencia Lógica de Adquisición: <span className="text-slate-600 font-normal">{rfq.title}</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Obra: <strong className="text-slate-700">{rfq.projectName}</strong> • Meta de Entrega: <strong className="text-slate-700">{rfq.targetDeliveryDays} días</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[11px] text-slate-400">Progreso del Proceso:</span>
          <div className="flex items-center gap-1 font-mono font-bold text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
            Fase {currentStep} de 4
          </div>
        </div>
      </div>

      {/* Stepper Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3">
        {steps.map((item) => {
          const Icon = item.icon;
          const isCurrent = currentStep === item.stepNumber;
          const isPast = currentStep > item.stepNumber;

          return (
            <button
              key={item.stepNumber}
              onClick={() => onStepChange(item.stepNumber)}
              className={`p-2.5 rounded-lg border text-left transition-all relative flex items-start gap-2.5 ${
                isCurrent
                  ? 'bg-amber-500/10 border-amber-400 text-slate-900 ring-2 ring-amber-400/20 shadow-xs'
                  : isPast
                  ? 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-700'
                  : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-500'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                  isCurrent
                    ? 'bg-amber-500 text-slate-950 font-black'
                    : isPast
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isPast ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Icon className="w-4 h-4" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold truncate ${isCurrent ? 'text-slate-950' : 'text-slate-800'}`}>
                    {item.title}
                  </span>
                  {item.badge && (
                    <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-slate-900 text-white ml-1">
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
