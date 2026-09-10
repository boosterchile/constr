import React, { useState } from 'react';
import {
  History,
  Search,
  Filter,
  Plus,
  TrendingUp,
  TrendingDown,
  Building,
  Calendar,
  DollarSign,
  Tag,
  CheckCircle2
} from 'lucide-react';
import { HistoricalPrice, RFQCategory } from '../types';
import { formatCurrency, formatDate } from '../utils/calculations';

interface HistoricalPricesViewProps {
  historicalPrices: HistoricalPrice[];
  onAddHistoricalPrice: (newPrice: HistoricalPrice) => void;
}

export const HistoricalPricesView: React.FC<HistoricalPricesViewProps> = ({
  historicalPrices,
  onAddHistoricalPrice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  // New item form state
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<RFQCategory>('materiales');
  const [newItemUnit, setNewItemUnit] = useState('m3');
  const [newItemPrice, setNewItemPrice] = useState<number>(50000);
  const [newItemSupplier, setNewItemSupplier] = useState('');
  const [newItemProject, setNewItemProject] = useState('Edificio Parque Almagro');
  const [newItemDate, setNewItemDate] = useState(new Date().toISOString().split('T')[0]);

  const filteredPrices = historicalPrices.filter((h) => {
    const matchesSearch =
      h.itemDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.projectName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat = selectedCategory === 'all' || h.category === selectedCategory;

    return matchesSearch && matchesCat;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemDesc || !newItemSupplier) return;

    const record: HistoricalPrice = {
      id: `hist-${Date.now()}`,
      itemDescription: newItemDesc,
      category: newItemCategory,
      unit: newItemUnit,
      unitPrice: newItemPrice,
      currency: 'CLP',
      supplierName: newItemSupplier,
      projectName: newItemProject,
      date: newItemDate,
      sourceQuoteOrInvoice: `OC-${Date.now().toString().slice(-4)}`,
    };

    onAddHistoricalPrice(record);
    setShowAddModal(false);
    setNewItemDesc('');
    setNewItemSupplier('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-500 text-slate-950 font-bold">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Catálogo de Precios Históricos de Obra
              </h1>
              <p className="text-xs text-slate-500">
                Base de datos de compras previas para contrastar precios unitarios y evitar sobrecostos en licitaciones.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Compra Histórica</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por material, proveedor o proyecto histórico..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="p-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:outline-none cursor-pointer"
          >
            <option value="all">Todas las Categorías</option>
            <option value="materiales">Materiales</option>
            <option value="maquinaria">Maquinaria</option>
            <option value="subcontratos">Subcontratos</option>
          </select>
        </div>
      </div>

      {/* Historical Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-3.5 pl-5">Ítem / Insumo</th>
                <th className="p-3.5">Categoría</th>
                <th className="p-3.5 text-right">Precio Unitario Histórico</th>
                <th className="p-3.5 text-center">Unidad</th>
                <th className="p-3.5">Proveedor Adjudicado</th>
                <th className="p-3.5">Obra / Proyecto</th>
                <th className="p-3.5">Fecha Compra</th>
                <th className="p-3.5">Documento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPrices.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3.5 pl-5 font-bold text-slate-900">
                    {record.itemDescription}
                  </td>
                  <td className="p-3.5">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {record.category}
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-mono font-black text-slate-900 text-sm">
                    {formatCurrency(record.unitPrice, record.currency)}
                  </td>
                  <td className="p-3.5 text-center text-slate-500 font-medium">
                    {record.unit}
                  </td>
                  <td className="p-3.5 text-slate-700 font-medium">
                    {record.supplierName}
                  </td>
                  <td className="p-3.5 text-slate-600">
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      {record.projectName}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-500 font-mono">
                    {formatDate(record.date)}
                  </td>
                  <td className="p-3.5 font-mono text-[11px] text-slate-400">
                    {record.sourceQuoteOrInvoice}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scaleUp"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                Registrar Nuevo Precio Histórico de Referencia
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción del Ítem</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Hormigón H-30 Bombeable"
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Categoría</label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value as RFQCategory)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none"
                  >
                    <option value="materiales">Materiales</option>
                    <option value="maquinaria">Maquinaria</option>
                    <option value="subcontratos">Subcontratos</option>
                    <option value="servicios">Servicios</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Unidad</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: m3, kg, gl, m2"
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Precio Unitario ($ CLP)</label>
                  <input
                    type="number"
                    required
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300 font-mono font-bold text-emerald-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de la Compra</label>
                  <input
                    type="date"
                    required
                    value={newItemDate}
                    onChange={(e) => setNewItemDate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Proveedor</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Cemento Polpaico"
                    value={newItemSupplier}
                    onChange={(e) => setNewItemSupplier(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Proyecto / Obra</label>
                  <input
                    type="text"
                    required
                    value={newItemProject}
                    onChange={(e) => setNewItemProject(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-xs"
              >
                Guardar en Historial
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
