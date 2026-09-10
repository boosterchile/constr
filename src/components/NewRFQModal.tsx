import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Building,
  Calendar,
  DollarSign,
  Truck,
  Layers,
  FolderOpen
} from 'lucide-react';
import { RFQ, ConstructionProject, RFQCategory, PriorityLevel, RFQItem } from '../types';

interface NewRFQModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ConstructionProject[];
  onCreateRFQ: (rfq: RFQ) => void;
}

export const NewRFQModal: React.FC<NewRFQModalProps> = ({
  isOpen,
  onClose,
  projects,
  onCreateRFQ,
}) => {
  const [projectId, setProjectId] = useState<string>(projects[0]?.id || 'proj-1');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RFQCategory>('materiales');
  const [priority, setPriority] = useState<PriorityLevel>('alta');
  const [targetDeliveryDays, setTargetDeliveryDays] = useState<number>(4);
  const [budgetEstimate, setBudgetEstimate] = useState<number>(25000000);
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<Array<{ description: string; quantity: number; unit: string; estimatedUnitPrice: number }>>([
    { description: 'Material / Servicio principal especificado según planos', quantity: 100, unit: 'm3', estimatedUnitPrice: 75000 },
  ]);

  if (!isOpen) return null;

  const currentProject = projects.find((p) => p.id === projectId) || projects[0];
  const autoCode = `SOL-2026-${Math.floor(100 + Math.random() * 900)}`;

  const handleAddItem = () => {
    setItems([
      ...items,
      { description: '', quantity: 1, unit: 'un', estimatedUnitPrice: 10000 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    const rfqItems: RFQItem[] = items.map((it, idx) => ({
      id: `item-${Date.now()}-${idx}`,
      description: it.description || 'Ítem especificado',
      quantity: Number(it.quantity) || 1,
      unit: it.unit || 'un',
      estimatedUnitPrice: Number(it.estimatedUnitPrice) || 0,
    }));

    const driveFolderPath = `Google Drive/Obras 2026/${currentProject.name}/Cotizaciones/${autoCode} - ${title.slice(0, 25)}`;

    const newRFQ: RFQ = {
      id: `rfq-${Date.now()}`,
      code: autoCode,
      projectId: currentProject.id,
      projectName: currentProject.name,
      title,
      category,
      priority,
      status: 'en_evaluacion',
      createdAt: new Date().toISOString().split('T')[0],
      deadline: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      targetDeliveryDays,
      budgetEstimate,
      currency: 'CLP',
      itemsRequested: rfqItems,
      description,
      driveFolderPath,
    };

    onCreateRFQ(newRFQ);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 my-6 space-y-5 animate-scaleUp"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-slate-900">
              Nueva Solicitud de Cotización (RFQ)
            </h2>
            <p className="text-xs text-slate-500">
              Define los insumos requeridos, plazo meta para la obra y carpeta Drive de respaldo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Obra & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Obra / Proyecto *</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 font-semibold text-slate-800 bg-slate-50 focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RFQCategory)}
                className="w-full p-2.5 rounded-lg border border-slate-300 font-medium text-slate-800 bg-slate-50 focus:outline-none"
              >
                <option value="materiales">Materiales de Construcción</option>
                <option value="maquinaria">Maquinaria & Equipos</option>
                <option value="subcontratos">Subcontratos & Mano de Obra</option>
                <option value="servicios">Servicios Técnicos</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Título / Requerimiento *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Suministro de Hormigón H-30 para Losas Piso 4 al 8"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 font-bold text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Plazo Meta & Presupuesto */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200">
              <label className="block font-black text-amber-950 mb-1 flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-amber-600" />
                Plazo Meta en Obra (Días) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={targetDeliveryDays}
                onChange={(e) => setTargetDeliveryDays(Number(e.target.value))}
                className="w-full p-1.5 rounded-md border border-amber-300 font-mono font-bold bg-white text-slate-900"
              />
              <span className="text-[10px] text-amber-800 block mt-1">
                Evaluará a los proveedores según este límite.
              </span>
            </div>

            <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
              <label className="block font-black text-emerald-950 mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                Presupuesto Oficial ($ CLP)
              </label>
              <input
                type="number"
                step="100000"
                value={budgetEstimate}
                onChange={(e) => setBudgetEstimate(Number(e.target.value))}
                className="w-full p-1.5 rounded-md border border-emerald-300 font-mono font-bold bg-white text-emerald-800"
              />
              <span className="text-[10px] text-emerald-800 block mt-1">
                Tope según presupuesto de licitación.
              </span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Prioridad de Obra</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full p-2.5 rounded-lg border border-slate-300 font-medium text-slate-800 focus:outline-none"
              >
                <option value="normal">Normal</option>
                <option value="alta">Alta</option>
                <option value="critica">Crítica (Ruta Crítica)</option>
              </select>
            </div>
          </div>

          {/* Items requested table */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700">Ítems / Cubicaciones Requeridas</label>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200"
              >
                <Plus className="w-3 h-3" />
                <span>Agregar Ítem</span>
              </button>
            </div>

            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {items.map((it, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <input
                    type="text"
                    required
                    placeholder="Descripción técnica del ítem"
                    value={it.description}
                    onChange={(e) => {
                      const copy = [...items];
                      copy[idx].description = e.target.value;
                      setItems(copy);
                    }}
                    className="flex-1 p-1.5 rounded border border-slate-300 bg-white"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Cant."
                    value={it.quantity}
                    onChange={(e) => {
                      const copy = [...items];
                      copy[idx].quantity = Number(e.target.value);
                      setItems(copy);
                    }}
                    className="w-20 p-1.5 rounded border border-slate-300 bg-white font-mono text-center"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Unidad (m3, kg)"
                    value={it.unit}
                    onChange={(e) => {
                      const copy = [...items];
                      copy[idx].unit = e.target.value;
                      setItems(copy);
                    }}
                    className="w-20 p-1.5 rounded border border-slate-300 bg-white text-center"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    disabled={items.length <= 1}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Live Drive Automation Preview */}
          <div className="bg-blue-50/80 p-3 rounded-xl border border-blue-200 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-blue-950 flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>Carpeta Generada Automáticamente en Google Drive según Código:</span>
              </span>
              <span className="font-mono font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                {autoCode}
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-700 truncate pl-5">
              Google Drive &gt; {currentProject.name} &gt; Cotizaciones &gt; <span className="font-bold text-blue-950">{autoCode} - {title ? title.slice(0, 30) : 'Requerimiento'}</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 text-[10px] font-mono text-slate-600 pl-5">
              <div className="bg-white p-1 rounded border border-blue-100 flex items-center gap-1">
                <span className="text-amber-500">📁</span> 01_Bases
              </div>
              <div className="bg-white p-1 rounded border border-blue-100 flex items-center gap-1">
                <span className="text-amber-500">📁</span> 02_Cotizaciones
              </div>
              <div className="bg-white p-1 rounded border border-blue-100 flex items-center gap-1">
                <span className="text-amber-500">📁</span> 03_Cuadro_Comp
              </div>
              <div className="bg-white p-1 rounded border border-blue-100 flex items-center gap-1">
                <span className="text-amber-500">📁</span> 04_OC_Respaldos
              </div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-sm transition-colors"
          >
            Crear Solicitud y Carpeta Drive
          </button>
        </div>
      </form>
    </div>
  );
};
