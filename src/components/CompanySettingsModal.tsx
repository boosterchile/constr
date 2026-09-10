import React, { useState } from 'react';
import {
  Building2,
  Users,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  Mail,
  Phone,
  Sliders,
  FolderOpen,
  DollarSign
} from 'lucide-react';
import { ConstructionCompanyUser, CompanySettings } from '../types';
import { formatCurrency } from '../utils/calculations';

interface CompanySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  companySettings: CompanySettings;
  onUpdateCompanySettings: (settings: CompanySettings) => void;
  users: ConstructionCompanyUser[];
  onUpdateUsers: (users: ConstructionCompanyUser[]) => void;
  currentUser: ConstructionCompanyUser | null;
}

export const CompanySettingsModal: React.FC<CompanySettingsModalProps> = ({
  isOpen,
  onClose,
  companySettings,
  onUpdateCompanySettings,
  users,
  onUpdateUsers,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'policies' | 'company'>('users');
  const [localSettings, setLocalSettings] = useState<CompanySettings>(companySettings);
  const [localUsers, setLocalUsers] = useState<ConstructionCompanyUser[]>(users);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // New User Form Modal/Section state
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<ConstructionCompanyUser['role']>('revisor_compras');
  const [newRoleLabel, setNewRoleLabel] = useState('Encargado de Cotizaciones');
  const [newDepartment, setNewDepartment] = useState('Adquisiciones');
  const [newPhone, setNewPhone] = useState('+56 9 ');
  const [newCanAward, setNewCanAward] = useState(false);
  const [newApprovalLimit, setNewApprovalLimit] = useState<number>(0);
  const [userFormError, setUserFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Toggle award permission for a user
  const handleToggleAwardPermission = (userId: string) => {
    setLocalUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const nextVal = !u.canAwardContracts;
          return {
            ...u,
            canAwardContracts: nextVal,
            approvalLimitClp: nextVal && (!u.approvalLimitClp || u.approvalLimitClp === 0) ? 50000000 : u.approvalLimitClp,
          };
        }
        return u;
      })
    );
  };

  // Update user limit
  const handleUpdateLimit = (userId: string, limit: number) => {
    setLocalUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, approvalLimitClp: limit } : u))
    );
  };

  // Delete / Remove user
  const handleDeleteUser = (userId: string) => {
    if (localUsers.length <= 1) {
      alert('Debe existir al menos un usuario corporativo en el sistema.');
      return;
    }
    setLocalUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  // Add new user submit
  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    if (!newName.trim() || !newEmail.trim()) {
      setUserFormError('Por favor completa el nombre y el correo corporativo.');
      return;
    }

    // Validate corporate email domain or email format
    const domain = localSettings.corporateDomain.toLowerCase();
    if (!newEmail.toLowerCase().endsWith(`@${domain}`) && !newEmail.includes('@')) {
      setUserFormError(`El correo corporativo debe pertenecer al dominio @${domain}`);
      return;
    }

    // Check duplicate
    if (localUsers.some((u) => u.email.toLowerCase() === newEmail.toLowerCase().trim())) {
      setUserFormError('Ya existe un usuario registrado con este correo corporativo.');
      return;
    }

    const newUser: ConstructionCompanyUser = {
      id: `user-cons-${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim().toLowerCase(),
      role: newRole,
      roleLabel: newRoleLabel || 'Especialista en Adquisiciones',
      companyName: localSettings.companyName,
      companyTaxId: localSettings.companyTaxId,
      canAwardContracts: newCanAward,
      approvalLimitClp: newCanAward ? (newApprovalLimit || 30000000) : 0,
      department: newDepartment,
      phone: newPhone,
      isPredefined: true,
    };

    setLocalUsers((prev) => [...prev, newUser]);
    setIsAddingUser(false);
    // Reset form
    setNewName('');
    setNewEmail('');
    setNewCanAward(false);
    setNewApprovalLimit(0);
  };

  const handleSaveAll = () => {
    onUpdateCompanySettings(localSettings);
    onUpdateUsers(localUsers);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 1200);
  };

  const authorizedAwardersCount = localUsers.filter((u) => u.canAwardContracts).length;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white">
                  Panel de Configuración de la Empresa
                </h2>
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30">
                  Corporativo
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {localSettings.companyName} • Gestión de accesos, permisos de adjudicación y políticas de compra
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
            onClick={() => setActiveTab('users')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'users'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Usuarios & Atribuciones de Adjudicación</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-300 font-mono">
              {localUsers.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('policies')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'policies'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Políticas de Adjudicación & Aprobación</span>
          </button>

          <button
            onClick={() => setActiveTab('company')}
            className={`pb-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'company'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Datos de la Empresa</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* TAB 1: GESTIÓN DE USUARIOS Y PERMISOS DE ADJUDICACIÓN */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              {/* Informative Callout */}
              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <h3 className="font-bold text-white text-sm">
                      Control Estricto de Adjudicación de Contratos
                    </h3>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed max-w-2xl">
                    Solo los usuarios con el atributo <strong>"Autorizado a Adjudicar"</strong> pueden aprobar formalmente la adjudicación a un proveedor en el comparador de ofertas. Los demás usuarios corporativos tienen perfil de análisis y cotización técnica.
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-700 shrink-0">
                  <span className="text-[11px] text-slate-400">Autorizadores activos:</span>
                  <span className="font-bold font-mono text-amber-400 text-sm">
                    {authorizedAwardersCount} / {localUsers.length}
                  </span>
                </div>
              </div>

              {/* Add user button */}
              <div className="flex justify-between items-center">
                <h4 className="font-extrabold uppercase tracking-wider text-slate-300 text-xs">
                  Usuarios Corporativos Predefinidos
                </h4>
                <button
                  type="button"
                  onClick={() => setIsAddingUser(!isAddingUser)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAddingUser ? 'Cancelar' : 'Agregar Usuario Corporativo'}</span>
                </button>
              </div>

              {/* Add User Form */}
              {isAddingUser && (
                <form
                  onSubmit={handleAddUserSubmit}
                  className="p-4 rounded-2xl bg-slate-800/95 border-2 border-amber-500/40 space-y-4 animate-scaleUp"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-700">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-amber-400" />
                      Registrar Nuevo Usuario Predefinido de la Empresa
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Dominio Requerido: @{localSettings.corporateDomain}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Nombre Completo:</label>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Ej. Ing. Fernando Silva"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Correo Corporativo:</label>
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder={`fsilva@${localSettings.corporateDomain}`}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Cargo / Título:</label>
                      <input
                        type="text"
                        value={newRoleLabel}
                        onChange={(e) => setNewRoleLabel(e.target.value)}
                        placeholder="Ej. Administrador de Obra / Subgerente de Compras"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Departamento / Área:</label>
                      <input
                        type="text"
                        value={newDepartment}
                        onChange={(e) => setNewDepartment(e.target.value)}
                        placeholder="Ej. Gerencia de Proyectos"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Adjudication permission toggle in create form */}
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-white block">
                          ¿Tiene atribución para autorizar y adjudicar contratos a proveedores?
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Habilita la firma formal de adjudicación en el comparador de ofertas.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={newCanAward}
                        onChange={(e) => setNewCanAward(e.target.checked)}
                        className="w-5 h-5 accent-amber-500 rounded cursor-pointer"
                      />
                    </div>

                    {newCanAward && (
                      <div className="pt-2 border-t border-slate-800 flex items-center gap-3">
                        <span className="text-slate-300 font-medium">Límite de Aprobación (CLP):</span>
                        <input
                          type="number"
                          value={newApprovalLimit}
                          onChange={(e) => setNewApprovalLimit(Number(e.target.value))}
                          placeholder="30000000"
                          className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono w-40 text-xs focus:border-amber-400 focus:outline-none"
                        />
                        <span className="text-[11px] text-slate-400">(0 = Sin límite de monto)</span>
                      </div>
                    )}
                  </div>

                  {userFormError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{userFormError}</span>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black shadow-sm"
                    >
                      Guardar y Habilitar Usuario
                    </button>
                  </div>
                </form>
              )}

              {/* Users Table */}
              <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950/40">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-800/80 text-slate-300 text-[11px] uppercase tracking-wider font-bold border-b border-slate-700">
                      <th className="p-3.5">Usuario Corporativo</th>
                      <th className="p-3.5">Correo Corporativo</th>
                      <th className="p-3.5">Cargo / Área</th>
                      <th className="p-3.5 text-center">Permiso Adjudicación</th>
                      <th className="p-3.5">Límite Aprobación</th>
                      <th className="p-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {localUsers.map((user) => {
                      const isSelf = currentUser?.id === user.id;
                      return (
                        <tr
                          key={user.id}
                          className={`hover:bg-slate-850/50 transition-colors ${
                            user.canAwardContracts ? 'bg-amber-500/5' : ''
                          }`}
                        >
                          <td className="p-3.5">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                                  user.canAwardContracts
                                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {user.name.charAt(0)}
                              </div>
                              <div>
                                <span className="font-bold text-white block">{user.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] text-amber-400 font-mono">
                                    (Tu usuario actual)
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5 font-mono text-slate-300 text-[11px]">
                            {user.email}
                          </td>

                          <td className="p-3.5 text-slate-300">
                            <span className="font-medium text-white block">{user.roleLabel}</span>
                            <span className="text-[10px] text-slate-400">{user.department || 'Operaciones'}</span>
                          </td>

                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleAwardPermission(user.id)}
                              className={`px-3 py-1 rounded-xl text-[11px] font-black transition-all inline-flex items-center gap-1.5 ${
                                user.canAwardContracts
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
                              }`}
                              title="Haz clic para alternar atribución de adjudicación"
                            >
                              {user.canAwardContracts ? (
                                <>
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>AUTORIZADO</span>
                                </>
                              ) : (
                                <>
                                  <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Solo Cotizar</span>
                                </>
                              )}
                            </button>
                          </td>

                          <td className="p-3.5 font-mono text-xs">
                            {user.canAwardContracts ? (
                              user.approvalLimitClp && user.approvalLimitClp > 0 ? (
                                <span className="text-emerald-400 font-bold">
                                  Hasta {formatCurrency(user.approvalLimitClp, 'CLP')}
                                </span>
                              ) : (
                                <span className="text-amber-400 font-bold">Sin Límite</span>
                              )
                            ) : (
                              <span className="text-slate-500">N/A (Sin permiso)</span>
                            )}
                          </td>

                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(user.id)}
                              disabled={isSelf}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                              title={isSelf ? 'No puedes eliminar tu propio usuario' : 'Eliminar usuario'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: POLÍTICAS DE ADJUDICACIÓN & APROBACIÓN */}
          {activeTab === 'policies' && (
            <div className="space-y-5">
              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-700">
                  <ShieldCheck className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">
                    Parámetros de Licitación y Adjudicación Corporativa
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">
                      Mínimo de Cotizaciones Recibidas para Adjudicar:
                    </label>
                    <select
                      value={localSettings.minQuotesToAward}
                      onChange={(e) =>
                        setLocalSettings({
                          ...localSettings,
                          minQuotesToAward: Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
                    >
                      <option value={1}>1 Cotización (Compra directa / Urgencia)</option>
                      <option value={2}>2 Cotizaciones</option>
                      <option value={3}>3 Cotizaciones (Política Estándar de Construcción)</option>
                      <option value={4}>4 Cotizaciones</option>
                      <option value={5}>5 Cotizaciones</option>
                    </select>
                    <p className="text-[11px] text-slate-400">
                      El comparador advertirá si se intenta adjudicar con menos del mínimo estipulado.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-300 block">
                      Umbral de Adjudicación con Doble Firma (CLP):
                    </label>
                    <input
                      type="number"
                      value={localSettings.requireDoubleApprovalThreshold}
                      onChange={(e) =>
                        setLocalSettings({
                          ...localSettings,
                          requireDoubleApprovalThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-400">
                      Montos superiores a este valor ({formatCurrency(localSettings.requireDoubleApprovalThreshold, 'CLP')}) requieren visado del Gerente de Operaciones.
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-700">
                    <div className="space-y-0.5">
                      <span className="font-bold text-white block">
                        Respaldo Automático de Actas en Google Drive
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Genera automáticamente la carpeta del proceso y archiva el PDF del acta y cuadro comparativo al adjudicar.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={localSettings.driveSyncEnabled}
                      onChange={(e) =>
                        setLocalSettings({
                          ...localSettings,
                          driveSyncEnabled: e.target.checked,
                        })
                      }
                      className="w-5 h-5 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-700">
                    <div className="space-y-0.5">
                      <span className="font-bold text-white block">
                        Permitir Recepción de Cotizaciones por Enlace / Invitado
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Proveedores sin cuenta activa previa pueden cotizar con su código de invitación oficial.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={localSettings.allowGuestQuotes}
                      onChange={(e) =>
                        setLocalSettings({
                          ...localSettings,
                          allowGuestQuotes: e.target.checked,
                        })
                      }
                      className="w-5 h-5 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DATOS DE LA EMPRESA */}
          {activeTab === 'company' && (
            <div className="space-y-4">
              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-700">
                  <Building2 className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">
                    Información Legal y Dominio Corporativo
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Razón Social:</label>
                    <input
                      type="text"
                      value={localSettings.companyName}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, companyName: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">RUT Empresa:</label>
                    <input
                      type="text"
                      value={localSettings.companyTaxId}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, companyTaxId: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">
                      Dominio Corporativo Autorizado:
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono">@</span>
                      <input
                        type="text"
                        value={localSettings.corporateDomain}
                        onChange={(e) =>
                          setLocalSettings({ ...localSettings, corporateDomain: e.target.value.replace('@', '') })
                        }
                        className="w-full pl-8 pr-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
                        placeholder="constructorapiloto.cl"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Solo usuarios predefinidos con este dominio corporativo podrán autenticarse en el acceso empresa.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Teléfono Central:</label>
                    <input
                      type="text"
                      value={localSettings.contactPhone}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, contactPhone: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="font-bold text-slate-300">Dirección Casa Matriz:</label>
                    <input
                      type="text"
                      value={localSettings.headquartersAddress}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, headquartersAddress: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {saveSuccess ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1 text-xs">
                <CheckCircle2 className="w-4 h-4" />
                ¡Cambios corporativos guardados con éxito!
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">
                Los cambios en permisos se aplican inmediatamente a la sesión de trabajo.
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
              onClick={handleSaveAll}
              className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02]"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Configuración</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
