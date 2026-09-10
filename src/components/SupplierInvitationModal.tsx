import React, { useState } from 'react';
import {
  X,
  Mail,
  Send,
  Copy,
  Check,
  ExternalLink,
  Building,
  Calendar,
  Clock,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react';
import { RFQ, SupplierInvitation } from '../types';

interface SupplierInvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  rfq: RFQ;
  onSimulateSupplierClick: (rfqCode: string) => void;
  onSaveInvitation?: (invitation: SupplierInvitation) => void;
}

export const SupplierInvitationModal: React.FC<SupplierInvitationModalProps> = ({
  isOpen,
  onClose,
  rfq,
  onSimulateSupplierClick,
  onSaveInvitation,
}) => {
  const [copied, setCopied] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newSupplierName, setNewSupplierName] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!isOpen) return null;

  // Generated unique supplier portal link
  const portalUrl = `https://cotizaconstruct.app/portal?codigo=${rfq.code}&obra=${rfq.projectId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(portalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newSupplierName) return;

    if (onSaveInvitation) {
      onSaveInvitation({
        id: `inv-${Date.now()}`,
        supplierName: newSupplierName,
        email: newEmail,
        sentAt: new Date().toISOString(),
        status: 'enviada',
        invitationUrl: portalUrl,
        rfqCode: rfq.code,
      });
    }

    setSentSuccess(true);
    setTimeout(() => {
      setSentSuccess(false);
      setNewEmail('');
      setNewSupplierName('');
    }, 3000);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
              <Mail className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900">
                  Enviar Invitación a Proveedores
                </h3>
                <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-mono font-bold text-xs">
                  {rfq.code}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Paso 2: Genera el código único y envía el acceso limitado para que los proveedores coticen.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RFQ Target info */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <span className="text-slate-500 block">Obra / Destino:</span>
            <strong className="text-slate-900">{rfq.projectName}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Fecha Límite Recepción:</span>
            <strong className="text-slate-900">{rfq.deadline}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Plazo Meta Requerido:</span>
            <strong className="text-slate-900">{rfq.targetDeliveryDays} días corridos</strong>
          </div>
        </div>

        {/* Unique Generated Link Box */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>Enlace Único de Acceso para el Proveedor (con Código Precargado):</span>
            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Acceso Protegido y Limitado
            </span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={portalUrl}
              className="flex-1 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-700 focus:outline-none select-all"
            />
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar Link'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Al abrir este link, el proveedor verá únicamente los datos de esta obra y código ({rfq.code}), pudiendo cotizar 4 o 5 productos y seleccionar si sus precios son netos o brutos.
          </p>
        </div>

        {/* Send Email Form */}
        <form onSubmit={handleSendEmail} className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5 text-amber-600" />
              Enviar Invitación Oficial por Correo Electrónico
            </h4>
            {sentSuccess && (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                ✓ Correo enviado con éxito
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Empresa Proveedora:
              </label>
              <input
                type="text"
                placeholder="Ej. Hormigones Bío Bío S.A."
                value={newSupplierName}
                onChange={(e) => setNewSupplierName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Correo del Contacto Comercial:
              </label>
              <input
                type="email"
                placeholder="ventas@proveedor.cl"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Email Preview Snippet */}
          <div className="bg-white p-3 rounded-lg border border-amber-200 text-[11px] text-slate-600 space-y-1 font-sans">
            <p className="font-semibold text-slate-800">
              Asunto: [Constructora - {rfq.projectName}] Solicitud de Cotización Oficial {rfq.code}
            </p>
            <p>
              Estimado(a) Proveedor(a): Le invitamos a cotizar los ítems requeridos para la obra <strong>{rfq.projectName}</strong>. Puede acceder directamente al portal seguro mediante el siguiente enlace: <span className="text-amber-700 underline font-mono">{rfq.code}</span>.
            </p>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={!newEmail || !newSupplierName}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enviar Invitación por Correo</span>
            </button>
          </div>
        </form>

        {/* Simulated Quick Action: Open as Supplier */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={() => {
              onClose();
              onSimulateSupplierClick(rfq.code);
            }}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs"
          >
            <ExternalLink className="w-4 h-4 text-emerald-200" />
            <span>Simular Acceso del Proveedor (Probar Portal con {rfq.code})</span>
          </button>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
