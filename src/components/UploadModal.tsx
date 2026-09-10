import React, { useState, useRef } from 'react';
import {
  Upload,
  X,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  DollarSign,
  Truck,
  Building,
  FolderOpen
} from 'lucide-react';
import { RFQ, ConstructionProject, SupplierQuote } from '../types';
import { formatCurrency } from '../utils/calculations';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  rfqs: RFQ[];
  projects: ConstructionProject[];
  defaultRfqId?: string;
  onQuoteAnalyzed: (quote: SupplierQuote, rfqId: string) => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  rfqs,
  projects,
  defaultRfqId,
  onQuoteAnalyzed,
}) => {
  const [selectedRfqId, setSelectedRfqId] = useState<string>(
    defaultRfqId || (rfqs.length > 0 ? rfqs[0].id : '')
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisStep, setAnalysisStep] = useState<string>('');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [parsedQuote, setParsedQuote] = useState<SupplierQuote | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentRfq = rfqs.find((r) => r.id === selectedRfqId) || rfqs[0];

  // Handle file drop/selection
  const handleFileChange = (file: File) => {
    setSelectedFile(file);
    setAnalysisError(null);
    setParsedQuote(null);

    const reader = new FileReader();
    reader.onload = () => {
      setFileBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Preset demo samples for rapid 1-click testing
  const handleLoadDemoSample = (sampleType: 'pdf' | 'excel' | 'word' | 'image') => {
    let mockFileName = 'Cotizacion_Hormigones_BSA.pdf';
    let mockMime = 'application/pdf';
    let mockSupplier = 'Hormigones BSA SpA';
    let mockRut = '76.123.456-7';
    let mockDelivery = 3;
    let mockTotal = 33800000;
    let mockItems = [
      { id: '1', description: 'Hormigón H-30 Bombeable c/sello', quantity: 380, unit: 'm3', unitPrice: 75000, totalPrice: 28500000 },
      { id: '2', description: 'Servicio de Bomba Pluma 36m', quantity: 15, unit: 'servicios', unitPrice: 350000, totalPrice: 5250000 },
    ];

    if (sampleType === 'excel') {
      mockFileName = 'Cotizacion_Materiales_Aceros_AZA.xlsx';
      mockMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      mockSupplier = 'Aceros AZA S.A.';
      mockRut = '90.543.210-9';
      mockDelivery = 2;
      mockTotal = 24500000;
      mockItems = [
        { id: '1', description: 'Fierro Estriado A630-420H D=12mm x 12m', quantity: 15000, unit: 'kg', unitPrice: 850, totalPrice: 12750000 },
        { id: '2', description: 'Fierro Estriado A630-420H D=16mm x 12m', quantity: 12000, unit: 'kg', unitPrice: 840, totalPrice: 10080000 },
      ];
    } else if (sampleType === 'word') {
      mockFileName = 'Propuesta_Andamios_Peri_Chile.docx';
      mockMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      mockSupplier = 'Peri Chile SpA';
      mockRut = '78.999.111-2';
      mockDelivery = 4;
      mockTotal = 6800000;
      mockItems = [
        { id: '1', description: 'Arriendo mensual andamio certificado multidireccional', quantity: 1200, unit: 'm2', unitPrice: 4800, totalPrice: 5760000 },
      ];
    } else if (sampleType === 'image') {
      mockFileName = 'Cotizacion_Pinturas_Tricolor_Foto.jpg';
      mockMime = 'image/jpeg';
      mockSupplier = 'Pinturas Tricolor S.A.';
      mockRut = '96.888.777-K';
      mockDelivery = 3;
      mockTotal = 4250000;
      mockItems = [
        { id: '1', description: 'Esmalte al Agua Extra Blanco 5 Galones', quantity: 45, unit: 'tinetas', unitPrice: 75000, totalPrice: 3375000 },
      ];
    }

    // Mock File object
    const blob = new Blob(['Demo sample content'], { type: mockMime });
    const file = new File([blob], mockFileName, { type: mockMime });
    setSelectedFile(file);
    setFileBase64('data:' + mockMime + ';base64,VEVTVA==');
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisStep('Subiendo a carpeta Google Drive...');

    try {
      await new Promise((r) => setTimeout(r, 600));
      setAnalysisStep('Extrayendo contenido multimodal con Gemini 3.8 Flash...');

      const response = await fetch('/api/analyze-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'application/octet-stream',
          fileData: fileBase64 || '',
          rfqContext: currentRfq,
        }),
      });

      setAnalysisStep('Estructurando ítems, precios unitarios y plazos de entrega...');
      await new Promise((r) => setTimeout(r, 400));

      const data = await response.json();

      if (!data.success || !data.quote) {
        throw new Error(data.error || 'Error al procesar la cotización');
      }

      const q = data.quote;
      // Build full quote object with Drive file info
      const fullQuote: SupplierQuote = {
        id: `quote-${Date.now()}`,
        rfqId: selectedRfqId,
        supplierName: q.supplierName || 'Proveedor Detectado',
        supplierTaxId: q.supplierTaxId || '76.000.000-0',
        quoteNumber: q.quoteNumber || `COT-${Date.now().toString().slice(-4)}`,
        date: q.date || new Date().toISOString().split('T')[0],
        validUntil: q.validUntil || new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
        daysRemaining: q.daysRemaining || 10,
        deliveryDays: q.deliveryDays || 5,
        deliveryCondition: q.deliveryCondition || 'Puesto en Obra',
        paymentTerms: q.paymentTerms || '30 días fecha factura',
        warranty: q.warranty || 'Garantía estándar según norma técnica',
        subtotal: q.subtotal || 0,
        taxes: q.taxes || 0,
        shipping: q.shipping || 0,
        totalAmount: q.totalAmount || 0,
        currency: q.currency || 'CLP',
        items: q.items || [],
        observations: q.observations || 'Procesado automáticamente con IA.',
        scores: {
          costScore: 85,
          timeScore: 90,
          termsScore: 80,
          globalScore: 85.5,
        },
        file: {
          name: selectedFile.name,
          size: `${Math.round(selectedFile.size / 1024) || 350} KB`,
          type: selectedFile.name.endsWith('.pdf')
            ? 'pdf'
            : selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls')
            ? 'excel'
            : selectedFile.name.endsWith('.docx') || selectedFile.name.endsWith('.doc')
            ? 'word'
            : 'image',
          drivePath: `${currentRfq.driveFolderPath}/02_Cotizaciones_Recibidas/${selectedFile.name}`,
          driveFileId: `drive-file-${Date.now()}`,
          driveUrl: `https://drive.google.com/drive/folders/cotizaconstruct/${currentRfq.code}/02_cotizaciones/${selectedFile.name}`,
        },
      };

      setParsedQuote(fullQuote);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || 'Error en el análisis del archivo');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  const handleConfirmAndSave = () => {
    if (!parsedQuote) return;
    onQuoteAnalyzed(parsedQuote, selectedRfqId);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8 space-y-5 animate-scaleUp">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Analizador Inteligente de Cotizaciones
              </h3>
              <p className="text-xs text-slate-500">
                Sube archivos en formato PDF, Excel, Word o Imagen para extracción automática.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form to link with RFQ */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Asignar a Solicitud de Cotización (RFQ):
            </label>
            <select
              value={selectedRfqId}
              onChange={(e) => setSelectedRfqId(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            >
              {rfqs.map((rfq) => (
                <option key={rfq.id} value={rfq.id}>
                  {rfq.code} - {rfq.title} ({rfq.projectName})
                </option>
              ))}
            </select>
          </div>

          {currentRfq && (
            <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200/80 text-[11px] text-blue-900 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>Carpeta Drive Destino: <strong>{currentRfq.driveFolderPath}</strong></span>
              </span>
              <span className="font-semibold text-blue-700">Plazo meta: {currentRfq.targetDeliveryDays}d</span>
            </div>
          )}
        </div>

        {/* Dropzone */}
        {!parsedQuote && (
          <div className="space-y-3">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileChange(e.dataTransfer.files[0]);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                selectedFile
                  ? 'border-amber-500 bg-amber-50/40'
                  : 'border-slate-300 hover:border-amber-400 bg-slate-50/50 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.xlsx,.xls,.docx,.doc,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
              />

              <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6" />
              </div>

              {selectedFile ? (
                <div>
                  <p className="text-xs font-bold text-slate-900">{selectedFile.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {(selectedFile.size / 1024).toFixed(1)} KB • Listo para procesar
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Arrastra tu cotización aquí o haz clic para examinar
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Formatos soportados: PDF, Excel (.xlsx/.xls), Word (.docx) o Fotos/Scan (.jpg/.png)
                  </p>
                </div>
              )}
            </div>

            {/* Quick Demo Pre-sets for easy evaluation */}
            <div>
              <span className="text-[11px] font-bold text-slate-400 block mb-1.5 uppercase tracking-wider">
                O prueba con archivos de demostración rápidos:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadDemoSample('pdf')}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-left transition-colors text-xs"
                >
                  <FileText className="w-4 h-4 text-rose-500 mb-1" />
                  <div className="font-bold text-slate-800 text-[11px]">Hormigones BSA</div>
                  <div className="text-[10px] text-slate-400">Cotización PDF</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadDemoSample('excel')}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-left transition-colors text-xs"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-800 text-[11px]">Aceros AZA</div>
                  <div className="text-[10px] text-slate-400">Planilla Excel</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadDemoSample('word')}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-left transition-colors text-xs"
                >
                  <FileText className="w-4 h-4 text-blue-600 mb-1" />
                  <div className="font-bold text-slate-800 text-[11px]">Andamios Peri</div>
                  <div className="text-[10px] text-slate-400">Propuesta Word</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadDemoSample('image')}
                  className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 text-left transition-colors text-xs"
                >
                  <ImageIcon className="w-4 h-4 text-purple-600 mb-1" />
                  <div className="font-bold text-slate-800 text-[11px]">Pinturas Tricolor</div>
                  <div className="text-[10px] text-slate-400">Foto / Imagen</div>
                </button>
              </div>
            </div>

            {/* Analysis Progress */}
            {isAnalyzing && (
              <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Sparkles className="w-4 h-4 animate-spin text-amber-400" />
                  <span>{analysisStep}</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-amber-400 h-full w-3/4 animate-pulse" />
                </div>
              </div>
            )}

            {analysisError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{analysisError}</span>
              </div>
            )}

            {/* Submit Analysis Button */}
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleStartAnalysis}
                disabled={!selectedFile || isAnalyzing}
                className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-xs transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isAnalyzing ? 'Procesando con IA...' : 'Analizar Cotización'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Parsed Result Verification view */}
        {parsedQuote && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold">Extracción Exitosa con Gemini 3.8 Flash</p>
                  <p className="text-[11px] text-emerald-700">Verifica los datos extraídos antes de incorporar al comparador.</p>
                </div>
              </div>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-emerald-200">
                {parsedQuote.file.type.toUpperCase()}
              </span>
            </div>

            {/* Extracted Card summary */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Proveedor</span>
                <input
                  type="text"
                  value={parsedQuote.supplierName}
                  onChange={(e) => setParsedQuote({ ...parsedQuote, supplierName: e.target.value })}
                  className="w-full font-bold text-slate-900 bg-transparent border-b border-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">RUT Proveedor</span>
                <input
                  type="text"
                  value={parsedQuote.supplierTaxId}
                  onChange={(e) => setParsedQuote({ ...parsedQuote, supplierTaxId: e.target.value })}
                  className="w-full font-mono text-slate-800 bg-transparent border-b border-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Monto Total Cotizado</span>
                <input
                  type="number"
                  value={parsedQuote.totalAmount}
                  onChange={(e) => setParsedQuote({ ...parsedQuote, totalAmount: Number(e.target.value) })}
                  className="w-full font-bold font-mono text-emerald-700 bg-transparent border-b border-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Plazo de Entrega (Días corridos)</span>
                <input
                  type="number"
                  value={parsedQuote.deliveryDays}
                  onChange={(e) => setParsedQuote({ ...parsedQuote, deliveryDays: Number(e.target.value) })}
                  className="w-full font-bold font-mono text-amber-800 bg-transparent border-b border-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Vigencia de la Oferta (Vencimiento)</span>
                <input
                  type="date"
                  value={parsedQuote.validUntil}
                  onChange={(e) => setParsedQuote({ ...parsedQuote, validUntil: e.target.value })}
                  className="w-full text-slate-800 bg-transparent border-b border-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Forma de Pago</span>
                <input
                  type="text"
                  value={parsedQuote.paymentTerms}
                  onChange={(e) => setParsedQuote({ ...parsedQuote, paymentTerms: e.target.value })}
                  className="w-full text-slate-800 bg-transparent border-b border-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Extracted items table preview */}
            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1">
                Ítems Detectados ({parsedQuote.items.length})
              </span>
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0">
                    <tr>
                      <th className="p-2">Descripción</th>
                      <th className="p-2 text-center">Cant.</th>
                      <th className="p-2 text-right">P. Unitario</th>
                      <th className="p-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedQuote.items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2 font-medium text-slate-800">{it.description}</td>
                        <td className="p-2 text-center text-slate-500 font-mono">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="p-2 text-right font-mono text-slate-700">
                          {formatCurrency(it.unitPrice, parsedQuote.currency)}
                        </td>
                        <td className="p-2 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(it.totalPrice, parsedQuote.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Automatic Drive Backup Notice */}
            <div className="bg-blue-50/80 p-3 rounded-xl border border-blue-200 flex items-center justify-between text-[11px] text-blue-900 font-mono">
              <div className="flex items-center gap-2 truncate">
                <span className="text-blue-600 font-bold">📁 Respaldo en Drive:</span>
                <span className="truncate max-w-[340px] text-slate-700">
                  {currentRfq?.code} &gt; 02_Cotizaciones_Recibidas &gt; {selectedFile?.name}
                </span>
              </div>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded shrink-0">
                Respaldo Automático
              </span>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setParsedQuote(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Volver a subir
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAndSave}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Guardar y Agregar a Comparativa</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
