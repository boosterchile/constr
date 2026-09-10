import React, { useState } from 'react';
import {
  Users,
  Building2,
  Lock,
  Save,
  CheckCircle2,
  X,
  FileCheck2,
  CreditCard,
  Truck,
  ShieldCheck,
  AlertCircle,
  FileText,
  KeyRound,
  History
} from 'lucide-react';
import { RegisteredSupplierProfile, SupplierQuote } from '../types';
import { formatCurrency, formatDate } from '../utils/calculations';

interface SupplierSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: RegisteredSupplierProfile;
  onUpdateSupplier: (updatedSupplier: RegisteredSupplierProfile) => void;
  quotes?: SupplierQuote[];
}

export const SupplierSettingsModal: React.FC<SupplierSettingsModalProps> = ({
  isOpen,
  onClose,
  supplier,
  onUpdateSupplier,
  quotes = [],
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'commercial' | 'security' | 'history'>('profile');
  
  // Profile state
  const [companyName, setCompanyName] = useState(supplier.companyName);
  const [taxId, setTaxId] = useState(supplier.taxId);
  const [businessCategory, setBusinessCategory] = useState(supplier.businessCategory);
  const [contactName, setContactName] = useState(supplier.contactName);
  const [email, setEmail] = useState(supplier.email);
  const [phone, setPhone] = useState(supplier.phone);
  const [address, setAddress] = useState(supplier.address);
  const [city, setCity] = useState(supplier.city);

  // Commercial conditions
  const [defaultPaymentTerms, setDefaultPaymentTerms] = useState(supplier.defaultPaymentTerms);
  const [defaultDeliveryCondition, setDefaultDeliveryCondition] = useState(supplier.defaultDeliveryCondition);
  const [defaultWarranty, setDefaultWarranty] = useState(supplier.defaultWarranty);
  const [bankAccountDetails, setBankAccountDetails] = useState(
    supplier.bankAccountDetails || 'Banco de Chile • Cta Cte 00-12345-09 • Transferencias directas'
  );

  // Security state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityMessage, setSecurityMessage] = useState<string | null>(null);

  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  // Filter quotes submitted by this supplier
  const supplierQuotes = quotes.filter(
    (q) =>
      q.supplierTaxId === supplier.taxId ||
      q.supplierName.toLowerCase().includes(supplier.companyName.toLowerCase().slice(0, 5))
  );

  const handleSaveProfileAndTerms = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const updated: RegisteredSupplierProfile = {
      ...supplier,
      companyName,
      taxId,
      businessCategory,
      contactName,
      email,
      phone,
      address,
      city,
      defaultPaymentTerms,
      defaultDeliveryCondition,
      defaultWarranty,
      bankAccountDetails,
    };

    onUpdateSupplier(updated);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 1200);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 4) {
      setSecurityMessage('La contraseña debe tener al menos 4 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityMessage('Las contraseñas no coinciden.');
      return;
    }

    const updated: RegisteredSupplierProfile = {
      ...supplier,
      password: newPassword,
    };

    onUpdateSupplier(updated);
    setSecurityMessage('¡Contraseña actualizada con éxito!');
    setNewPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setTimeout(() => setSecurityMessage(null), 3000);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black shadow-lg shadow-blue-600/20">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white">
                  Panel de Configuración del Proveedor
                </h2>
                <span className="text-[10px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
                  {supplier.username ? `@${supplier.username}` : 'Proveedor Registrado'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {supplier.companyName} • RUT: {supplier.taxId}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/50 px-6 pt-3 gap-2 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Datos de la Empresa</span>
          </button>

          <button
            onClick={() => setActiveTab('commercial')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'commercial'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Condiciones Predeterminadas</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'security'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Seguridad & Acceso</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Historial de Cotizaciones</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-300 font-mono">
              {supplierQuotes.length}
            </span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* TAB 1: DATOS DE LA EMPRESA */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-700">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-blue-400" />
                    Identificación Comercial y de Contacto
                  </span>
                  <span className="text-[11px] text-emerald-400 font-mono">
                    Cuenta Activa para Licitaciones
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Razón Social:</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">RUT de la Empresa:</label>
                    <input
                      type="text"
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="font-bold text-slate-300">Giro Comercial / Rubro:</label>
                    <input
                      type="text"
                      value={businessCategory}
                      onChange={(e) => setBusinessCategory(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Nombre de Contacto Comercial:</label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Correo Electrónico:</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Teléfono Comercial:</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Ciudad / Región:</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="font-bold text-slate-300">Dirección / Planta Bodega:</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CONDICIONES PREDETERMINADAS */}
          {activeTab === 'commercial' && (
            <div className="space-y-4">
              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-blue-400" />
                    Condiciones Comerciales Predeterminadas
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Estos valores se precargarán automáticamente cada vez que envíes una nueva cotización a cualquier obra o proyecto de la constructora, ahorrándote tiempo.
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-700">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Forma y Plazo de Pago Habitual:</label>
                    <input
                      type="text"
                      value={defaultPaymentTerms}
                      onChange={(e) => setDefaultPaymentTerms(e.target.value)}
                      placeholder="Ej. 30 días contra factura con OC recibida"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Condición de Entrega Estándar:</label>
                    <input
                      type="text"
                      value={defaultDeliveryCondition}
                      onChange={(e) => setDefaultDeliveryCondition(e.target.value)}
                      placeholder="Ej. Puesto en Obra (Camión Mixer / Rampla)"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Garantía Técnica Estándar:</label>
                    <input
                      type="text"
                      value={defaultWarranty}
                      onChange={(e) => setDefaultWarranty(e.target.value)}
                      placeholder="Ej. Control de calidad según norma NCh y probetas certificadas"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Datos Bancarios para Transferencia / OC:</label>
                    <textarea
                      rows={2}
                      value={bankAccountDetails}
                      onChange={(e) => setBankAccountDetails(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-blue-400 focus:outline-none font-mono text-xs"
                      placeholder="Banco, Tipo de cuenta, Número, Rut para pago"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SEGURIDAD & ACCESO */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-4">
                <div className="space-y-1 pb-2 border-b border-slate-700">
                  <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-blue-400" />
                    Credenciales de Acceso
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Tu nombre de usuario te identifica en la plataforma de proveedores.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="font-bold text-slate-300">Nombre de Usuario Actual:</label>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 font-mono font-bold text-blue-400 flex items-center justify-between">
                    <span>@{supplier.username || 'usuario_proveedor'}</span>
                    <span className="text-[10px] text-slate-500 font-sans uppercase font-bold">
                      Identificador Permanente
                    </span>
                  </div>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-3 pt-2 border-t border-slate-700">
                  <h4 className="font-bold text-white text-xs">Cambiar Contraseña:</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-slate-300 text-[11px]">Nueva Contraseña:</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-blue-400 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-300 text-[11px]">Confirmar Nueva Contraseña:</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-blue-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {securityMessage && (
                    <div
                      className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                        securityMessage.includes('éxito')
                          ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
                          : 'bg-rose-500/20 border-rose-500/30 text-rose-300'
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{securityMessage}</span>
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm transition-all"
                    >
                      Actualizar Contraseña
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: HISTORIAL DE COTIZACIONES ENVIADAS */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-xs">
                  Cotizaciones Presentadas por {supplier.companyName}
                </h4>
                <span className="text-[11px] text-slate-400">
                  Total: {supplierQuotes.length} registradas
                </span>
              </div>

              {supplierQuotes.length === 0 ? (
                <div className="p-8 text-center bg-slate-800/40 rounded-2xl border border-slate-700 space-y-2">
                  <FileText className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="font-bold text-slate-300">Aún no has enviado cotizaciones en este ambiente.</p>
                  <p className="text-slate-500 text-[11px]">
                    Al ingresar al portal y enviar tu propuesta, quedará registrada automáticamente aquí.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {supplierQuotes.map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white font-mono">{q.quoteNumber}</span>
                          <span className="text-[10px] uppercase font-bold bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-500/30">
                            {q.status || 'En Evaluación'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Entrega: <strong>{q.deliveryDays} días</strong> • Condición: {q.deliveryCondition}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-base font-black font-mono text-emerald-400 block">
                          {formatCurrency(q.totalAmount, q.currency)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Neto: {formatCurrency(q.subtotal, q.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3">
          <div>
            {saveSuccess && (
              <span className="text-emerald-400 font-bold flex items-center gap-1 text-xs">
                <CheckCircle2 className="w-4 h-4" />
                ¡Datos del proveedor guardados correctamente!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => handleSaveProfileAndTerms()}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all hover:scale-[1.02]"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Cambios</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
