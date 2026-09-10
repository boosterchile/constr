import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  Upload,
  Sparkles,
  Building,
  CheckCircle2,
  Calendar,
  Clock,
  DollarSign,
  Truck,
  ShieldCheck,
  FolderOpen,
  AlertCircle,
  HelpCircle,
  AlertTriangle,
  ArrowRight,
  FileText,
  Lock,
  ChevronRight,
  Mail,
  FileSpreadsheet,
  Download,
  Send,
  UserCheck,
  UserX,
  Home,
  Info,
  Check,
  X
} from 'lucide-react';
import {
  RFQ,
  SupplierQuote,
  ConstructionProject,
  QuoteItem,
  RegisteredSupplierProfile,
  SupplierAuthMode,
  SupplierSubmissionMode
} from '../types';
import { formatCurrency } from '../utils/calculations';

interface SupplierPortalViewProps {
  rfqs: RFQ[];
  projects: ConstructionProject[];
  initialRfqCode?: string;
  supplierProfile?: RegisteredSupplierProfile | null;
  supplierAuthMode?: SupplierAuthMode;
  onQuoteSubmitted: (quote: SupplierQuote, rfqId: string) => void;
  onOpenUploadModal: () => void;
  onBackToConstructora?: () => void;
  onBackToHome?: () => void;
  onSwitchSupplierMode?: (mode: SupplierAuthMode) => void;
}

export const SupplierPortalView: React.FC<SupplierPortalViewProps> = ({
  rfqs,
  projects,
  initialRfqCode,
  supplierProfile,
  supplierAuthMode = 'guest',
  onQuoteSubmitted,
  onOpenUploadModal,
  onBackToConstructora,
  onBackToHome,
  onSwitchSupplierMode,
}) => {
  // Find initial RFQ by code if provided, or default to first
  const initialRfq = (initialRfqCode ? rfqs.find((r) => r.code === initialRfqCode) : null) || rfqs[0];

  const [selectedRfqId, setSelectedRfqId] = useState<string>(initialRfq?.id || '');
  const currentRfq = rfqs.find((r) => r.id === selectedRfqId) || initialRfq;

  // Mode: upload_file (Adjuntar de ERP/Sistema - Principal) vs online_form (Cotizar en Línea - Pequeños Proveedores)
  const [submissionMode, setSubmissionMode] = useState<SupplierSubmissionMode>('upload_file');

  // Supplier Form State
  const [supplierName, setSupplierName] = useState(supplierProfile?.companyName || '');
  const [supplierTaxId, setSupplierTaxId] = useState(supplierProfile?.taxId || '');
  const [contactName, setContactName] = useState(supplierProfile?.contactName || '');
  const [contactEmail, setContactEmail] = useState(supplierProfile?.email || '');
  const [contactPhone, setContactPhone] = useState(supplierProfile?.phone || '');
  const [quoteNumber, setQuoteNumber] = useState('');

  // Tax and Price Mode: 'neto' (default for construction) vs 'bruto'
  const [priceMode, setPriceMode] = useState<'neto' | 'bruto'>('neto');

  // Lead time, validity, shipping, conditions
  const [deliveryDays, setDeliveryDays] = useState(currentRfq?.targetDeliveryDays || 5);
  const [validDays, setValidDays] = useState(15);
  const [shippingCost, setShippingCost] = useState(0);
  const [shippingCondition, setShippingCondition] = useState<'incluido' | 'cobrado'>('incluido');
  const [paymentTerms, setPaymentTerms] = useState(
    supplierProfile?.defaultPaymentTerms || '30 días contra factura con OC'
  );
  const [warranty, setWarranty] = useState(
    supplierProfile?.defaultWarranty || 'Garantía técnica según fabricante y norma INN'
  );
  const [observations, setObservations] = useState('');

  // File Upload State with Strict Format Control
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    size: string;
    type: 'pdf' | 'excel';
    lastModified?: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // ERP Commercial Summary (when uploading official file)
  const [erpNetoAmount, setErpNetoAmount] = useState<number>(0);
  const [erpCurrency, setErpCurrency] = useState(currentRfq?.currency || 'CLP');

  // Per-item quotation state (for online_form mode)
  const [itemsState, setItemsState] = useState<{
    [reqItemId: string]: {
      isQuoted: boolean;
      unitPrice: number;
      brandOrSpec: string;
      notQuotedReason: string;
    };
  }>({});

  // Receipt modal state after submission
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    quote: SupplierQuote;
    sentToEmail: string;
    isOnlineForm: boolean;
  } | null>(null);

  // Sync with supplierProfile when it changes
  useEffect(() => {
    if (supplierProfile) {
      setSupplierName(supplierProfile.companyName);
      setSupplierTaxId(supplierProfile.taxId);
      setContactName(supplierProfile.contactName);
      setContactEmail(supplierProfile.email);
      setContactPhone(supplierProfile.phone);
      if (supplierProfile.defaultPaymentTerms) setPaymentTerms(supplierProfile.defaultPaymentTerms);
      if (supplierProfile.defaultWarranty) setWarranty(supplierProfile.defaultWarranty);
    }
  }, [supplierProfile]);

  // Initialize or update items state and default ERP budget estimate when RFQ changes
  useEffect(() => {
    if (!currentRfq) return;
    const initial: typeof itemsState = {};
    let totalEstimated = 0;
    currentRfq.itemsRequested.forEach((it) => {
      const price = it.estimatedUnitPrice || 10000;
      initial[it.id] = {
        isQuoted: true,
        unitPrice: price,
        brandOrSpec: '',
        notQuotedReason: '',
      };
      totalEstimated += price * it.quantity;
    });
    setItemsState(initial);
    if (!erpNetoAmount) {
      setErpNetoAmount(totalEstimated);
    }
  }, [currentRfq?.id]);

  if (!currentRfq) {
    return (
      <div className="p-8 text-center text-slate-500">
        No hay solicitudes de cotización disponibles.
      </div>
    );
  }

  // File Format Validator: Strictly limits to PDF and Excel (.xlsx, .xls)
  const validateAndSetFile = (file: File) => {
    setFileError(null);
    const fileName = file.name.toLowerCase();
    const isPdf = fileName.endsWith('.pdf');
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

    if (!isPdf && !isExcel) {
      setFileError(
        'Tipo de archivo no permitido. Para evitar errores en la lectura de las cotizaciones y auditoría de obra, solo se aceptan documentos PDF comerciales nativos (.pdf) o planillas Microsoft Excel (.xlsx, .xls).'
      );
      return false;
    }

    if (file.size > 15 * 1024 * 1024) {
      setFileError('El archivo excede el tamaño máximo permitido de 15 MB.');
      return false;
    }

    const sizeKb = Math.round(file.size / 1024);
    const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

    setAttachedFile({
      name: file.name,
      size: sizeStr,
      type: isPdf ? 'pdf' : 'excel',
      lastModified: new Date(file.lastModified).toISOString().split('T')[0],
    });

    if (!quoteNumber) {
      setQuoteNumber(`COT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    }

    return true;
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  // Calculations for online_form mode
  const quotedItems = currentRfq.itemsRequested.filter(
    (it) => itemsState[it.id]?.isQuoted
  );
  const quotedCount = quotedItems.length;
  const totalRequestedCount = currentRfq.itemsRequested.length;
  const isPartial = quotedCount < totalRequestedCount;

  let rawSum = 0;
  currentRfq.itemsRequested.forEach((it) => {
    const state = itemsState[it.id];
    if (state?.isQuoted && state.unitPrice > 0) {
      rawSum += state.unitPrice * it.quantity;
    }
  });

  const effectiveShipping = shippingCondition === 'cobrado' ? Number(shippingCost || 0) : 0;

  // In online_form mode:
  let formCalculatedNeto = 0;
  let formCalculatedIva = 0;
  let formCalculatedTotalBruto = 0;

  if (priceMode === 'neto') {
    formCalculatedNeto = rawSum + effectiveShipping;
    formCalculatedIva = Math.round(formCalculatedNeto * 0.19);
    formCalculatedTotalBruto = formCalculatedNeto + formCalculatedIva;
  } else {
    formCalculatedTotalBruto = rawSum + effectiveShipping;
    formCalculatedNeto = Math.round(formCalculatedTotalBruto / 1.19);
    formCalculatedIva = formCalculatedTotalBruto - formCalculatedNeto;
  }

  // In upload_file mode:
  const uploadEffectiveNeto = erpNetoAmount > 0 ? erpNetoAmount : rawSum;
  const uploadCalculatedIva = Math.round(uploadEffectiveNeto * 0.19);
  const uploadCalculatedTotalBruto = uploadEffectiveNeto + uploadCalculatedIva;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!supplierName.trim() || !supplierTaxId.trim()) {
      alert('Por favor complete la Razón Social y el RUT de la empresa proveedora.');
      return;
    }

    if (submissionMode === 'upload_file') {
      if (!attachedFile) {
        alert('Debe adjuntar la cotización oficial de su sistema (archivo .PDF o .XLSX).');
        return;
      }
      if (uploadEffectiveNeto <= 0) {
        alert('Por favor ingrese el monto neto total de la cotización adjunta.');
        return;
      }
    } else {
      if (quotedCount === 0) {
        alert('Debe cotizar al menos 1 producto en el formulario.');
        return;
      }
      if (!contactEmail.trim()) {
        alert('Debe ingresar un correo electrónico para enviarle su comprobante de respaldo.');
        return;
      }
    }

    const validUntilDate = new Date(Date.now() + validDays * 86400000).toISOString().split('T')[0];
    const generatedQuoteNumber = quoteNumber || `COT-${Date.now().toString().slice(-5)}`;

    const finalNeto = submissionMode === 'upload_file' ? uploadEffectiveNeto : formCalculatedNeto;
    const finalTaxes = submissionMode === 'upload_file' ? uploadCalculatedIva : formCalculatedIva;
    const finalTotal = submissionMode === 'upload_file' ? uploadCalculatedTotalBruto : formCalculatedTotalBruto;

    const generatedQuote: SupplierQuote = {
      id: `quote-portal-${Date.now()}`,
      rfqId: currentRfq.id,
      supplierName,
      supplierTaxId,
      supplierContact: {
        name: contactName || 'Ejecutivo Comercial',
        email: contactEmail || 'ventas@proveedor.cl',
        phone: contactPhone || '+56 9 0000 0000',
      },
      quoteNumber: generatedQuoteNumber,
      issueDate: new Date().toISOString().split('T')[0],
      date: new Date().toISOString().split('T')[0],
      validUntil: validUntilDate,
      daysRemaining: validDays,
      deliveryDays: Number(deliveryDays),
      deliveryCondition: shippingCondition === 'incluido'
        ? 'Puesto en Obra (Flete Incluido)'
        : `Puesto en Obra (+ Flete ${formatCurrency(effectiveShipping, currentRfq.currency)})`,
      paymentTerms,
      warranty,
      currency: currentRfq.currency,
      priceInputMode: priceMode,
      subtotal: finalNeto,
      shipping: effectiveShipping,
      taxes: finalTaxes,
      totalAmount: finalTotal,
      submissionSource: 'portal_web',
      isPartialQuote: submissionMode === 'online_form' ? isPartial : false,
      quotedItemsCount: submissionMode === 'online_form' ? quotedCount : currentRfq.itemsRequested.length,
      totalRequestedItemsCount: totalRequestedCount,
      validationStatus: 'validada',
      receivedAt: new Date().toLocaleDateString('es-CL') + ' ' + new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
      observations: observations || (
        submissionMode === 'upload_file'
          ? `Cotización oficial generada por sistema ERP adjunta (${attachedFile?.name}).`
          : (isPartial ? `Cotización parcial (${quotedCount} de ${totalRequestedCount} ítems). Respaldo enviado a ${contactEmail}.` : `Cotización completa vía portal web. Respaldo enviado a ${contactEmail}.`)
      ),
      file: {
        name: attachedFile?.name || `${currentRfq.code}_Cotizacion_${supplierName.replace(/\s+/g, '_')}.pdf`,
        size: attachedFile?.size || '620 KB',
        type: attachedFile?.type || 'pdf',
        drivePath: `${currentRfq.driveFolderPath}/02_Cotizaciones_Recibidas/${currentRfq.code}_${supplierName.replace(/\s+/g, '_')}.${attachedFile?.type === 'excel' ? 'xlsx' : 'pdf'}`,
        previewUrl: 'https://storage.googleapis.com/demo/sample-quote.pdf',
      },
      scores: {
        costScore: 92,
        timeScore: Number(deliveryDays) <= currentRfq.targetDeliveryDays ? 95 : 75,
        termsScore: 90,
        globalScore: 92.5,
        isRecommended: false,
        badge: submissionMode === 'upload_file'
          ? `Adjunto ERP (${attachedFile?.type?.toUpperCase()})`
          : (isPartial ? `Cotización Parcial (${quotedCount}/${totalRequestedCount})` : 'Ingreso Portal Web'),
      },
      items: currentRfq.itemsRequested.map((it) => {
        if (submissionMode === 'upload_file') {
          const proportionalPrice = Math.round(uploadEffectiveNeto / currentRfq.itemsRequested.length / it.quantity);
          return {
            id: `item-q-${it.id}-${Date.now()}`,
            matchedRequestedItemId: it.id,
            description: it.description,
            quantity: it.quantity,
            unit: it.unit,
            unitPrice: proportionalPrice,
            totalPrice: proportionalPrice * it.quantity,
            brandOrSpec: 'Según cotización adjunta',
            isQuoted: true,
          };
        } else {
          const itemState = itemsState[it.id] || {
            isQuoted: false,
            unitPrice: 0,
            brandOrSpec: '',
            notQuotedReason: 'No disponible'
          };
          return {
            id: `item-q-${it.id}-${Date.now()}`,
            matchedRequestedItemId: it.id,
            description: it.description,
            quantity: it.quantity,
            unit: it.unit,
            unitPrice: itemState.isQuoted ? itemState.unitPrice : 0,
            totalPrice: itemState.isQuoted ? itemState.unitPrice * it.quantity : 0,
            brandOrSpec: itemState.brandOrSpec || 'Estándar',
            isQuoted: itemState.isQuoted,
            notQuotedReason: itemState.notQuotedReason,
          };
        }
      }),
    };

    onQuoteSubmitted(generatedQuote, currentRfq.id);

    setSubmittedReceipt({
      quote: generatedQuote,
      sentToEmail: contactEmail || 'tu correo registrado',
      isOnlineForm: submissionMode === 'online_form',
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner: Status of Provider Session & Quick Access Links */}
      <div className="bg-slate-900 text-white rounded-3xl p-4 sm:p-5 shadow-xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black shrink-0 shadow-lg shadow-blue-600/20">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                Portal Oficial de Proveedores
              </span>
              {supplierAuthMode === 'with_account' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Sesión con Cuenta Previa
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1">
                  <UserX className="w-3 h-3" />
                  Ingreso sin Cuenta (Invitado)
                </span>
              )}
            </div>
            <h1 className="text-base sm:text-lg font-black text-white mt-0.5">
              Envío de Propuesta Comercial a Obra
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span>Inicio / Cambiar</span>
            </button>
          )}

          {onBackToConstructora && (
            <button
              onClick={onBackToConstructora}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Panel Constructora</span>
            </button>
          )}
        </div>
      </div>

      {/* Preloaded Account Notice */}
      {supplierAuthMode === 'with_account' && supplierProfile && (
        <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-2xl p-4 text-xs text-emerald-200 flex items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <span className="font-extrabold text-white">
                Datos de cuenta precargados: {supplierProfile.companyName}
              </span>
              <p className="text-[11px] text-emerald-300/80">
                RUT: {supplierProfile.taxId} • Contacto: {supplierProfile.contactName} ({supplierProfile.email}) • Giro: {supplierProfile.businessCategory}
              </p>
            </div>
          </div>

          {onSwitchSupplierMode && (
            <button
              type="button"
              onClick={() => onSwitchSupplierMode('guest')}
              className="text-[11px] font-bold text-emerald-300 underline hover:text-white shrink-0"
            >
              Cotizar como invitado
            </button>
          )}
        </div>
      )}

      {/* RFQ Selector Card */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              1. Solicitud de Cotización (RFQ) Asignada
            </span>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span>{currentRfq.title}</span>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {currentRfq.code}
              </span>
            </h2>
          </div>

          {rfqs.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Cambiar RFQ:</span>
              <select
                value={selectedRfqId}
                onChange={(e) => setSelectedRfqId(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {rfqs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs border-t border-slate-100">
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-slate-400 text-[10px] block font-medium">Obra Destino:</span>
            <span className="font-bold text-slate-800 truncate block">{currentRfq.projectName}</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-slate-400 text-[10px] block font-medium">Fecha Límite:</span>
            <span className="font-bold text-slate-800 block">{currentRfq.deadline}</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-slate-400 text-[10px] block font-medium">Plazo Requerido:</span>
            <span className="font-bold text-amber-600 block">{currentRfq.targetDeliveryDays} días corridos</span>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span className="text-slate-400 text-[10px] block font-medium">Ítems Solicitados:</span>
            <span className="font-bold text-slate-800 block">{currentRfq.itemsRequested.length} partidas</span>
          </div>
        </div>
      </div>

      {/* SUBMISSION MODE SELECTOR (The key feature requested) */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            2. Modalidad de Envío de la Cotización
          </span>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            ¿Cómo deseas presentar tu propuesta comercial?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Option A: Adjuntar Cotización Oficial de tu Sistema / ERP (Default & Recommended) */}
          <button
            type="button"
            onClick={() => setSubmissionMode('upload_file')}
            className={`p-4 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-between gap-3 ${
              submissionMode === 'upload_file'
                ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full border border-blue-200">
                  Recomendado
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                Adjuntar Cotización de tu Sistema / ERP
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Si tu empresa emite cotizaciones en <strong>Softland, SAP, Defontana, ERP interno u Office</strong>, adjunta tu documento oficial en PDF o Excel sin reescribir partida por partida.
              </p>
            </div>

            <div className="text-[11px] font-semibold text-blue-700 flex items-center gap-1.5 pt-2 border-t border-slate-200/60">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Formatos auditados: PDF o Planilla Excel</span>
            </div>
          </button>

          {/* Option B: Cotizar en Línea Ítem por Ítem (Alternative for small suppliers with email backup) */}
          <button
            type="button"
            onClick={() => setSubmissionMode('online_form')}
            className={`p-4 rounded-2xl border-2 text-left transition-all relative flex flex-col justify-between gap-3 ${
              submissionMode === 'online_form'
                ? 'border-amber-500 bg-amber-50/40 ring-2 ring-amber-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                  Proveedores Pequeños
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm">
                Cotizar en Línea Partida por Partida
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                ¿No cuentas con cotización emitida en tu sistema? Completa los precios en este formulario y <strong>te enviaremos una copia de respaldo formal a tu correo</strong>.
              </p>
            </div>

            <div className="text-[11px] font-semibold text-amber-800 flex items-center gap-1.5 pt-2 border-t border-slate-200/60">
              <Mail className="w-3.5 h-3.5 text-amber-600" />
              <span>Respaldo con folio enviado a tu correo</span>
            </div>
          </button>
        </div>
      </div>

      {/* Main Quotation Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 3: Datos de la Empresa Proveedora */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              3. Datos Comerciales de la Empresa
            </span>
            {supplierAuthMode === 'with_account' && (
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Precargados desde tu cuenta
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-700">Razón Social de la Empresa:</label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Ej. Cemento y Hormigones del Sur SpA"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">RUT Empresa (con guión):</label>
              <input
                type="text"
                value={supplierTaxId}
                onChange={(e) => setSupplierTaxId(e.target.value)}
                placeholder="76.123.456-7"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-medium"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Nombre de Contacto / Vendedor:</label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ej. Juan Pérez - Ejecutivo de Cuentas"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 flex items-center justify-between">
                <span>Correo Electrónico (para respaldo):</span>
                {submissionMode === 'online_form' && (
                  <span className="text-[10px] text-amber-600 font-extrabold uppercase">
                    Obligatorio para respaldo
                  </span>
                )}
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="ventas@proveedor.cl"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono"
                required={submissionMode === 'online_form'}
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Teléfono Directo:</label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+56 9 1234 5678"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">N° de Cotización de tu Sistema:</label>
              <input
                type="text"
                value={quoteNumber}
                onChange={(e) => setQuoteNumber(e.target.value)}
                placeholder="Ej. COT-2026-9812"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-bold"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4 - A: ADJUNTAR ARCHIVO (when submissionMode === 'upload_file') */}
        {submissionMode === 'upload_file' && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  4. Adjuntar Documento de tu Sistema (ERP / Software)
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Control Estricto de Formatos para Lectura Automatizada
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                PDF comercial nativo o Excel (.xlsx)
              </span>
            </div>

            {/* Strict File Format Notice */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium">
                  <strong>Regla de Integridad:</strong> Para garantizar una lectura sin errores en la matriz comparativa y en el almacenamiento de Google Drive, <strong>únicamente se aceptan documentos PDF comerciales o planillas Excel oficiales (.xlsx, .xls)</strong>.
                </p>
                <p className="text-[11px] text-slate-500">
                  Formatos de texto plano (.txt), archivos comprimidos (.zip) o imágenes sin texto seleccionable están restringidos para evitar inconsistencias de auditoría.
                </p>
              </div>
            </div>

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleFileDrop}
              className={`p-6 sm:p-8 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
                isDragOver
                  ? 'border-blue-500 bg-blue-50/60 scale-[1.01]'
                  : attachedFile
                  ? 'border-emerald-400 bg-emerald-50/40'
                  : 'border-slate-300 hover:border-blue-400 bg-slate-50/50'
              }`}
              onClick={() => document.getElementById('supplier-file-input')?.click()}
            >
              <input
                id="supplier-file-input"
                type="file"
                accept=".pdf,.xlsx,.xls"
                onChange={handleFileInputChange}
                className="hidden"
              />

              {attachedFile ? (
                <div className="space-y-3 max-w-md mx-auto">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md">
                    {attachedFile.type === 'excel' ? (
                      <FileSpreadsheet className="w-6 h-6" />
                    ) : (
                      <FileCheck2 className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <span className="font-black text-slate-900 text-sm sm:text-base block truncate">
                      {attachedFile.name}
                    </span>
                    <span className="text-xs text-emerald-700 font-mono">
                      {attachedFile.size} • Formato {attachedFile.type.toUpperCase()} Validado Correctamente
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        document.getElementById('supplier-file-input')?.click();
                      }}
                      className="text-xs text-blue-600 font-bold hover:underline"
                    >
                      Reemplazar archivo
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAttachedFile(null);
                      }}
                      className="text-xs text-rose-600 font-bold hover:underline"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 max-w-sm mx-auto">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-800 text-sm block">
                      Arrastra tu cotización aquí o haz clic para buscar
                    </span>
                    <span className="text-xs text-slate-500">
                      Archivos permitidos: PDF oficial o Excel (.xlsx, .xls) — Máximo 15 MB
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Error Message if wrong format attempted */}
            {fileError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{fileError}</span>
              </div>
            )}

            {/* Summary Amounts of the Attached ERP Quote */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label className="font-bold text-slate-800 text-xs block">
                Montos Comerciales Totales (según documento adjunto):
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-slate-600 font-semibold">Monto Neto Subtotal:</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-mono">$</span>
                    <input
                      type="number"
                      value={erpNetoAmount || ''}
                      onChange={(e) => setErpNetoAmount(Math.max(0, Number(e.target.value)))}
                      placeholder="0"
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-bold text-slate-900"
                      required
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">Antes de IVA (19%)</span>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 font-semibold">IVA 19% (calculado):</label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 font-mono font-bold text-slate-700">
                    {formatCurrency(uploadCalculatedIva, currentRfq.currency)}
                  </div>
                  <span className="text-[10px] text-slate-400">Impuesto fiscal</span>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-600 font-semibold">Total Facturado Bruto:</label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 font-mono font-black text-blue-900 text-sm">
                    {formatCurrency(uploadCalculatedTotalBruto, currentRfq.currency)}
                  </div>
                  <span className="text-[10px] text-blue-700 font-medium">Neto + IVA 19%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4 - B: COTIZAR EN LÍNEA ÍTEM POR ÍTEM (when submissionMode === 'online_form') */}
        {submissionMode === 'online_form' && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  4. Desglose de Partidas a Cotizar
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  Ingreso Partida por Partida (Con opción de cotizaciones parciales)
                </h3>
              </div>

              {/* Price mode toggle */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-medium">
                <span className="text-slate-500 text-[11px] pl-1">Precios ingresados:</span>
                <button
                  type="button"
                  onClick={() => setPriceMode('neto')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    priceMode === 'neto'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Neto (Recomendado)
                </button>
                <button
                  type="button"
                  onClick={() => setPriceMode('bruto')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    priceMode === 'bruto'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Total c/ IVA
                </button>
              </div>
            </div>

            {/* Email Backup Callout for small suppliers */}
            <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
              <Mail className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold block">
                  Respaldo Automático a tu Correo Electrónico
                </span>
                <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                  Al enviar esta cotización, el sistema generará de forma automática tu comprobante oficial con número de folio y <strong>lo enviará de inmediato a {contactEmail ? <strong>{contactEmail}</strong> : 'tu correo'}</strong> como respaldo administrativo formal.
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div className="space-y-3">
              {currentRfq.itemsRequested.map((it, idx) => {
                const state = itemsState[it.id] || {
                  isQuoted: true,
                  unitPrice: 0,
                  brandOrSpec: '',
                  notQuotedReason: ''
                };
                const totalItem = state.isQuoted ? state.unitPrice * it.quantity : 0;

                return (
                  <div
                    key={it.id}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      state.isQuoted
                        ? 'bg-slate-50/60 border-slate-200'
                        : 'bg-slate-100/40 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={state.isQuoted}
                          onChange={() => {
                            setItemsState((prev) => ({
                              ...prev,
                              [it.id]: {
                                ...prev[it.id],
                                isQuoted: !prev[it.id]?.isQuoted,
                              },
                            }));
                          }}
                          className="mt-1 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800">
                            {idx + 1}. {it.description}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            Cantidad requerida: <strong>{it.quantity} {it.unit}</strong>
                          </span>
                        </div>
                      </div>

                      {state.isQuoted && (
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block font-mono">Subtotal Partida:</span>
                          <span className="text-sm font-mono font-black text-slate-900">
                            {formatCurrency(totalItem, currentRfq.currency)}
                          </span>
                        </div>
                      )}
                    </div>

                    {state.isQuoted ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-xs">
                        <div className="space-y-1">
                          <label className="font-semibold text-slate-600">
                            Precio Unitario ({priceMode.toUpperCase()}):
                          </label>
                          <input
                            type="number"
                            value={state.unitPrice || ''}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value));
                              setItemsState((prev) => ({
                                ...prev,
                                [it.id]: { ...prev[it.id], unitPrice: val },
                              }));
                            }}
                            placeholder="0"
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-bold"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-semibold text-slate-600">
                            Marca / Ficha Técnica Opcional:
                          </label>
                          <input
                            type="text"
                            value={state.brandOrSpec}
                            onChange={(e) => {
                              const val = e.target.value;
                              setItemsState((prev) => ({
                                ...prev,
                                [it.id]: { ...prev[it.id], brandOrSpec: val },
                              }));
                            }}
                            placeholder="Ej. Sika, Melón, AZA, etc."
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-200 text-xs">
                        <input
                          type="text"
                          value={state.notQuotedReason}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItemsState((prev) => ({
                              ...prev,
                              [it.id]: { ...prev[it.id], notQuotedReason: val },
                            }));
                          }}
                          placeholder="Motivo por el cual no se cotiza (ej. Sin stock, fuera de giro)"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Calculations Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Partidas ({quotedCount} cotizadas de {totalRequestedCount}):</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatCurrency(rawSum, currentRfq.currency)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Flete / Despacho a Obra:</span>
                <span className="font-mono font-bold text-slate-800">
                  {shippingCondition === 'incluido'
                    ? 'Incluido en precio'
                    : formatCurrency(effectiveShipping, currentRfq.currency)}
                </span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>IVA 19%:</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatCurrency(formCalculatedIva, currentRfq.currency)}
                </span>
              </div>

              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>Total Facturado a la Obra:</span>
                <span className="font-mono text-blue-700">
                  {formatCurrency(formCalculatedTotalBruto, currentRfq.currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Section 5: Condiciones Comerciales y Plazos */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            5. Condiciones Comerciales & Logística
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 flex items-center justify-between">
                <span>Plazo de Entrega en Obra (Días):</span>
                <span className="text-[10px] text-slate-400">
                  Requerido: {currentRfq.targetDeliveryDays} días
                </span>
              </label>
              <input
                type="number"
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Validez de la Oferta (Días):</label>
              <input
                type="number"
                value={validDays}
                onChange={(e) => setValidDays(Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Condición de Entrega:</label>
              <select
                value={shippingCondition}
                onChange={(e) => setShippingCondition(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-medium"
              >
                <option value="incluido">Puesto en Obra (Flete incluido en el valor)</option>
                <option value="cobrado">Puesto en Obra (Flete se cobra por separado)</option>
              </select>
            </div>

            {shippingCondition === 'cobrado' && (
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Valor Flete Adicional ($):</label>
                <input
                  type="number"
                  value={shippingCost || ''}
                  onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value)))}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none font-mono font-bold"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Forma de Pago:</label>
              <input
                type="text"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="font-bold text-slate-700">Garantía / Cumplimiento Técnico:</label>
              <input
                type="text"
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="font-bold text-slate-700">Observaciones Comerciales:</label>
              <textarea
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Indicar condiciones de descarga, restricciones de horario de mixer o grúa, etc."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-500 focus:outline-none text-xs"
              />
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="bg-slate-900 text-white rounded-3xl p-5 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-0.5 text-center sm:text-left">
            <span className="text-xs font-bold text-amber-400 flex items-center justify-center sm:justify-start gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Custodia Segura en Google Drive & Auditoría</span>
            </span>
            <p className="text-[11px] text-slate-400">
              Se creará el registro con hash de integridad SHA-256 en la carpeta de la obra.
            </p>
          </div>

          <button
            id="btn-submit-quote-portal"
            type="submit"
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Send className="w-4 h-4" />
            <span>
              {submissionMode === 'upload_file'
                ? 'Enviar Cotización Oficial a Obra'
                : 'Enviar Cotización & Recibir Respaldo'}
            </span>
          </button>
        </div>
      </form>

      {/* CONFIRMATION & EMAIL BACKUP MODAL */}
      {submittedReceipt && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
            {/* Header */}
            <div className="text-center space-y-2 pb-3 border-b border-slate-100">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <h3 className="text-xl font-black text-slate-900">
                ¡Cotización Recibida Exitosamente!
              </h3>
              <p className="text-xs text-slate-500">
                Recepción registrada en la carpeta oficial de Google Drive de la obra
              </p>
            </div>

            {/* Email Backup Simulation Box */}
            {submittedReceipt.isOnlineForm && (
              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 text-xs text-amber-900 space-y-2">
                <div className="flex items-center gap-2 font-bold text-amber-950">
                  <Mail className="w-4 h-4 text-amber-600" />
                  <span>Respaldo Enviado a tu Correo Electrónico</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Hemos enviado una copia fiel de esta propuesta con su comprobante de recepción oficial a:
                  <br />
                  <strong className="font-mono text-amber-950 underline">{submittedReceipt.sentToEmail}</strong>
                </p>
                <div className="text-[10px] text-amber-700/90 font-mono bg-white/70 p-2 rounded-xl border border-amber-200/60">
                  Asunto: [Respaldo Oficial] Comprobante de Cotización {submittedReceipt.quote.quoteNumber} — {currentRfq.code} ({currentRfq.projectName})
                </div>
              </div>
            )}

            {/* Quote details */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">N° Cotización:</span>
                <span className="font-mono font-bold text-slate-900">
                  {submittedReceipt.quote.quoteNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Proveedor:</span>
                <span className="font-bold text-slate-900">
                  {submittedReceipt.quote.supplierName} ({submittedReceipt.quote.supplierTaxId})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Monto Neto:</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatCurrency(submittedReceipt.quote.subtotal, currentRfq.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total con IVA:</span>
                <span className="font-mono font-extrabold text-blue-700">
                  {formatCurrency(submittedReceipt.quote.totalAmount, currentRfq.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plazo Ofrecido:</span>
                <span className="font-bold text-slate-800">
                  {submittedReceipt.quote.deliveryDays} días corridos
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ruta en Google Drive:</span>
                <span className="font-mono text-[10px] text-slate-600 truncate max-w-[280px]">
                  {submittedReceipt.quote.file.drivePath}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2 text-xs">
              {onBackToConstructora && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedReceipt(null);
                    onBackToConstructora();
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Ver en Panel Constructora</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSubmittedReceipt(null)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>Aceptar y Finalizar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
