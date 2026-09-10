import React from 'react';
import {
  HardHat,
  Building2,
  Bell,
  Plus,
  Upload,
  Layers,
  BarChart3,
  History,
  FileCheck2,
  FolderOpen,
  Inbox,
  Users,
  Shield,
  FileText,
  Home,
  LogOut,
  UserCheck,
  User,
  Settings
} from 'lucide-react';
import {
  ConstructionProject,
  PlatformRoleMode,
  ConstructionCompanyUser,
  RegisteredSupplierProfile,
  SupplierAuthMode
} from '../types';

export type MainNavTab = 'dashboard' | 'inbox' | 'comparador' | 'historico' | 'portal' | 'drive';

interface NavbarProps {
  projects: ConstructionProject[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  activeTab: MainNavTab;
  onTabChange: (tab: MainNavTab) => void;
  roleMode: PlatformRoleMode;
  onRoleModeChange: (mode: PlatformRoleMode) => void;
  urgentAlertsCount: number;
  totalReceivedQuotesCount: number;
  currentUser?: ConstructionCompanyUser | null;
  currentSupplier?: RegisteredSupplierProfile | null;
  supplierAuthMode?: SupplierAuthMode;
  onGoToHome: () => void;
  onLogoutCompany: () => void;
  onOpenUpload: () => void;
  onOpenNewRFQ: () => void;
  onOpenAlerts: () => void;
  onOpenCompanySettings?: () => void;
  onOpenSupplierSettings?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
  activeTab,
  onTabChange,
  roleMode,
  onRoleModeChange,
  urgentAlertsCount,
  totalReceivedQuotesCount,
  currentUser,
  currentSupplier,
  supplierAuthMode,
  onGoToHome,
  onLogoutCompany,
  onOpenUpload,
  onOpenNewRFQ,
  onOpenAlerts,
  onOpenCompanySettings,
  onOpenSupplierSettings,
}) => {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo & Brand + Home button */}
          <div className="flex items-center gap-3">
            <button
              onClick={onGoToHome}
              title="Volver a la Página Inicial Home"
              className="flex items-center gap-3 group text-left focus:outline-none"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-amber-500/20 ring-2 ring-amber-400/30 shrink-0 group-hover:scale-105 transition-transform">
                <HardHat className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-lg tracking-tight text-white group-hover:text-amber-400 transition-colors">
                    Cotiza<span className="text-amber-400">Construct</span>
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-400/10 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400/20 hidden sm:inline-block">
                    Piloto 2026
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 hidden lg:block truncate max-w-[320px]">
                  Centralizada • Cotizaciones & Adjudicación de Proveedores
                </p>
              </div>
            </button>
          </div>

          {/* Center: Role Switcher & User Profile */}
          <div className="flex items-center gap-2">
            {/* Active User Badge / Switcher */}
            {roleMode === 'constructora' ? (
              <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
                <button
                  onClick={() => onRoleModeChange('constructora')}
                  className="px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 bg-amber-500 text-slate-950 shadow-xs"
                >
                  <HardHat className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Panel Constructora</span>
                  <span className="sm:hidden">Empresa</span>
                </button>

                <button
                  onClick={() => onRoleModeChange('proveedor')}
                  className="px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Portal Proveedores</span>
                  <span className="sm:hidden">Proveedores</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
                <button
                  onClick={() => onRoleModeChange('constructora')}
                  className="px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <HardHat className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Panel Constructora</span>
                </button>

                <button
                  onClick={() => onRoleModeChange('proveedor')}
                  className="px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 bg-blue-600 text-white shadow-xs"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Portal Proveedor Activo</span>
                  <span className="sm:hidden">Proveedor</span>
                </button>
              </div>
            )}

            {/* User details badge in Constructora mode */}
            {roleMode === 'constructora' && currentUser && (
              <div className="hidden xl:flex items-center gap-2 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700/80 text-xs">
                <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-[10px] shrink-0">
                  {currentUser.name.charAt(0)}
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-white font-bold block">{currentUser.name}</span>
                    {currentUser.canAwardContracts ? (
                      <span
                        className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded font-bold"
                        title={`Atribución legal para adjudicar contratos hasta ${currentUser.approvalLimitClp ? `$${currentUser.approvalLimitClp.toLocaleString('es-CL')} CLP` : 'Sin límite'}`}
                      >
                        🛡️ Adjudica
                      </span>
                    ) : (
                      <span
                        className="text-[9px] bg-slate-700 text-slate-400 px-1.5 py-0.2 rounded font-medium"
                        title="Sin atribución delegada para adjudicar contratos"
                      >
                        Revisor
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{currentUser.roleLabel}</span>
                </div>
              </div>
            )}

            {/* Supplier details badge in Proveedor mode */}
            {roleMode === 'proveedor' && (
              <div className="hidden md:flex items-center gap-2 bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-slate-700/80 text-xs">
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="leading-tight">
                  <span className="text-white font-bold block truncate max-w-[160px]">
                    {currentSupplier?.companyName || 'Proveedor Invitado'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {supplierAuthMode === 'with_account' ? 'Cuenta Registrada' : 'Sin Cuenta'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Project Selector (only if in constructora mode) */}
          {roleMode === 'constructora' && (
            <div className="hidden lg:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
              <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs text-slate-400 font-medium">Obra:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => onSelectProject(e.target.value)}
                className="bg-transparent text-xs text-slate-200 font-medium focus:outline-none cursor-pointer pr-2 max-w-[170px] truncate"
              >
                <option value="all" className="bg-slate-800 text-slate-200">
                  🏢 Todas las Obras
                </option>
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id} className="bg-slate-800 text-slate-200">
                    {proj.name} ({proj.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quick Actions & Logout to Home */}
          <div className="flex items-center gap-2 sm:gap-3">
            {roleMode === 'constructora' ? (
              <>
                {/* Company Settings Button */}
                {onOpenCompanySettings && (
                  <button
                    id="btn-company-settings"
                    onClick={onOpenCompanySettings}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-amber-400 transition-colors flex items-center gap-1.5 text-xs font-semibold"
                    title="Configuración Empresa: Atribuciones de adjudicación, usuarios y parámetros corporativos"
                  >
                    <Settings className="w-4 h-4 text-amber-400" />
                    <span className="hidden xl:inline">Configuración</span>
                  </button>
                )}

                {/* Urgent Alerts Button */}
                <button
                  id="btn-alerts"
                  onClick={onOpenAlerts}
                  className={`relative p-2 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-medium ${
                    urgentAlertsCount > 0
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25 animate-pulse'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                  title="Alertas de vencimiento de ofertas"
                >
                  <Bell className="w-4 h-4" />
                  <span className="hidden 2xl:inline">Alertas</span>
                  {urgentAlertsCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {urgentAlertsCount}
                    </span>
                  )}
                </button>

                {/* Upload Quote button */}
                <button
                  id="btn-upload-quote"
                  onClick={onOpenUpload}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Upload className="w-4 h-4" />
                  <span className="hidden sm:inline">Subir Cotización (IA)</span>
                  <span className="sm:hidden">Subir</span>
                </button>

                {/* New RFQ button */}
                <button
                  id="btn-new-rfq"
                  onClick={onOpenNewRFQ}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-xs transition-all"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span className="hidden md:inline">Nueva Solicitud</span>
                </button>

                {/* Logout / Go Home */}
                <button
                  onClick={onLogoutCompany}
                  title="Cerrar sesión y volver a la página de inicio"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-rose-300 transition-colors flex items-center gap-1 text-xs"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden xl:inline">Salir</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                {currentSupplier && onOpenSupplierSettings && (
                  <button
                    id="btn-supplier-settings"
                    onClick={onOpenSupplierSettings}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-blue-300 text-xs font-bold flex items-center gap-1.5 transition-all"
                    title="Panel de Configuración de Perfil Comercial del Proveedor"
                  >
                    <Settings className="w-3.5 h-3.5 text-blue-400" />
                    <span className="hidden sm:inline">Configuración Proveedor</span>
                  </button>
                )}
                <button
                  onClick={onGoToHome}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <Home className="w-3.5 h-3.5 text-amber-400" />
                  <span>Inicio Home</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs - Sequential Workflow */}
        {roleMode === 'constructora' ? (
          <div className="flex items-center space-x-1 overflow-x-auto py-2 border-t border-slate-800/80 no-scrollbar">
            <button
              id="nav-tab-dashboard"
              onClick={() => onTabChange('dashboard')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'dashboard'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Paso 1: Solicitudes (RFQ)</span>
            </button>

            <button
              id="nav-tab-inbox"
              onClick={() => onTabChange('inbox')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'inbox'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Paso 3: Registro de Cotizaciones</span>
              {totalReceivedQuotesCount > 0 && (
                <span
                  className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                    activeTab === 'inbox'
                      ? 'bg-slate-950 text-amber-400'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {totalReceivedQuotesCount}
                </span>
              )}
            </button>

            <button
              id="nav-tab-comparador"
              onClick={() => onTabChange('comparador')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'comparador'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Paso 4: Matriz Comparativa & Decisión</span>
            </button>

            <button
              id="nav-tab-historico"
              onClick={() => onTabChange('historico')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'historico'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Precios Históricos</span>
            </button>

            <button
              id="nav-tab-drive"
              onClick={() => onTabChange('drive')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'drive'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Carpetas Drive</span>
              <span
                className="w-2 h-2 rounded-full bg-emerald-400 inline-block ml-0.5"
                title="Sincronizado"
              />
            </button>

            <button
              id="nav-tab-portal"
              onClick={() => onTabChange('portal')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ml-auto ${
                activeTab === 'portal'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-blue-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Ver Formulario / Portal Proveedor</span>
            </button>
          </div>
        ) : (
          <div className="py-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <strong>Modo Proveedor Activo:</strong> Vista oficial para adjuntar cotización de sistema o cotizar en línea.
            </span>
            <button
              onClick={() => onRoleModeChange('constructora')}
              className="text-amber-400 font-bold hover:underline"
            >
              ← Ir a Panel Constructora
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
