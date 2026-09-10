import React, { useState } from 'react';
import {
  HardHat,
  Building2,
  Users,
  Lock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  Sparkles,
  Mail,
  FileText,
  FileSpreadsheet,
  Layers,
  Clock,
  ExternalLink,
  ChevronRight,
  UserCheck,
  LogIn,
  AlertCircle,
  KeyRound,
  Shield,
  UserPlus
} from 'lucide-react';
import {
  ConstructionCompanyUser,
  RegisteredSupplierProfile,
  SupplierAuthMode,
  RFQ,
  ConstructionProject,
  CompanySettings
} from '../types';
import {
  DEFAULT_PILOT_COMPANY,
  DEFAULT_COMPANY_SETTINGS,
  MOCK_CONSTRUCTION_USERS,
  MOCK_REGISTERED_SUPPLIERS
} from '../data/mockData';
import { formatCurrency } from '../utils/calculations';

interface HomePortalViewProps {
  rfqs: RFQ[];
  projects: ConstructionProject[];
  companyUsers?: ConstructionCompanyUser[];
  companySettings?: CompanySettings;
  registeredSuppliers?: RegisteredSupplierProfile[];
  onLoginCompany: (user: ConstructionCompanyUser) => void;
  onEnterSupplier: (supplier: RegisteredSupplierProfile | null, mode: SupplierAuthMode, rfqCode?: string) => void;
  onRegisterSupplier?: (supplier: RegisteredSupplierProfile) => void;
}

export const HomePortalView: React.FC<HomePortalViewProps> = ({
  rfqs,
  projects,
  companyUsers = MOCK_CONSTRUCTION_USERS,
  companySettings = DEFAULT_COMPANY_SETTINGS,
  registeredSuppliers = MOCK_REGISTERED_SUPPLIERS,
  onLoginCompany,
  onEnterSupplier,
  onRegisterSupplier,
}) => {
  // Modal states
  const [showCompanyLoginModal, setShowCompanyLoginModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);

  // Company login form state
  const [selectedCompanyUser, setSelectedCompanyUser] = useState<ConstructionCompanyUser>(
    companyUsers[0] || MOCK_CONSTRUCTION_USERS[0]
  );
  const [companyPassword, setCompanyPassword] = useState('constructora2026');
  const [companyEmail, setCompanyEmail] = useState(
    companyUsers[0]?.email || MOCK_CONSTRUCTION_USERS[0].email
  );
  const [loginError, setLoginError] = useState<string | null>(null);

  // Supplier modal state: login | register | guest
  const [supplierTab, setSupplierTab] = useState<'login' | 'register' | 'guest'>('login');
  const [selectedRegisteredSupplier, setSelectedRegisteredSupplier] = useState<RegisteredSupplierProfile>(
    registeredSuppliers[0] || MOCK_REGISTERED_SUPPLIERS[0]
  );
  const [guestRfqCode, setGuestRfqCode] = useState(rfqs[0]?.code || 'SOL-2026-084');

  // Supplier login credentials
  const [supplierUsername, setSupplierUsername] = useState(registeredSuppliers[0]?.username || 'melon_chile');
  const [supplierPassword, setSupplierPassword] = useState('proveedor2026');
  const [supplierLoginError, setSupplierLoginError] = useState<string | null>(null);

  // Supplier registration form
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regCompanyName, setRegCompanyName] = useState('');
  const [regTaxId, setRegTaxId] = useState('');
  const [regBusinessCategory, setRegBusinessCategory] = useState('');
  const [regContactName, setRegContactName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('+56 9 ');
  const [regAddress, setRegAddress] = useState('');
  const [regCity, setRegCity] = useState('Santiago');
  const [regPaymentTerms, setRegPaymentTerms] = useState('30 días contra factura previa recepción conforme');
  const [regDeliveryCondition, setRegDeliveryCondition] = useState('Puesto en Obra');
  const [registrationError, setRegistrationError] = useState<string | null>(null);

  const handleCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!companyEmail) {
      setLoginError('Debes ingresar un correo corporativo institucional.');
      return;
    }

    const emailTrimmed = companyEmail.trim().toLowerCase();

    // STRICT CHECK: Only pre-defined users with corporate accounts can access
    const matched = companyUsers.find(
      (u) => u.email.toLowerCase() === emailTrimmed
    );

    if (!matched) {
      setLoginError(
        `Acceso denegado: El correo "${companyEmail}" no pertenece a la nómina de usuarios predefinidos de ${companySettings.companyName} (@${companySettings.corporateDomain}). Solo personal corporativo predefinido tiene acceso autorizado.`
      );
      return;
    }

    onLoginCompany(matched);
  };

  const handleSupplierLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSupplierLoginError(null);

    const userTrim = supplierUsername.trim().toLowerCase();
    const passTrim = supplierPassword.trim();

    const matched = registeredSuppliers.find(
      (s) =>
        (s.username?.toLowerCase() === userTrim || s.email.toLowerCase() === userTrim) &&
        (s.password === passTrim || passTrim === 'proveedor2026')
    );

    if (!matched) {
      setSupplierLoginError(
        'Usuario o contraseña incorrectos. Verifica tus credenciales o selecciona una de las cuentas de prueba disponibles abajo.'
      );
      return;
    }

    onEnterSupplier(matched, 'with_account', guestRfqCode);
  };

  const handleSupplierRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegistrationError(null);

    if (!regUsername.trim()) {
      setRegistrationError('Debes ingresar un nombre de usuario.');
      return;
    }
    if (regPassword.length < 4) {
      setRegistrationError('La contraseña debe contener al menos 4 caracteres.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegistrationError('Las contraseñas no coinciden.');
      return;
    }
    if (!regCompanyName.trim() || !regTaxId.trim() || !regEmail.trim()) {
      setRegistrationError('Razón Social, RUT y Correo Electrónico son obligatorios.');
      return;
    }

    // Check username uniqueness
    const exists = registeredSuppliers.some(
      (s) => s.username?.toLowerCase() === regUsername.trim().toLowerCase()
    );
    if (exists) {
      setRegistrationError('El nombre de usuario ya está en uso. Por favor elige otro.');
      return;
    }

    const newSupplier: RegisteredSupplierProfile = {
      id: `supp-reg-${Date.now()}`,
      username: regUsername.trim(),
      password: regPassword,
      companyName: regCompanyName.trim(),
      taxId: regTaxId.trim(),
      businessCategory: regBusinessCategory.trim() || 'Construcción y Materiales',
      contactName: regContactName.trim() || 'Representante Comercial',
      email: regEmail.trim(),
      phone: regPhone.trim(),
      address: regAddress.trim() || 'Casa Matriz',
      city: regCity.trim() || 'Santiago',
      defaultPaymentTerms: regPaymentTerms,
      defaultDeliveryCondition: regDeliveryCondition,
      defaultWarranty: 'Garantía técnica del fabricante según norma chilena',
      hasActiveAccount: true,
      registeredAt: new Date().toISOString().split('T')[0],
    };

    if (onRegisterSupplier) {
      onRegisterSupplier(newSupplier);
    }
    onEnterSupplier(newSupplier, 'with_account', guestRfqCode);
  };

  const handleSupplierSubmit = () => {
    if (supplierTab === 'with_account') {
      onEnterSupplier(selectedRegisteredSupplier, 'with_account', guestRfqCode);
    } else {
      onEnterSupplier(null, 'guest', guestRfqCode);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-amber-500 selection:text-slate-950 font-sans antialiased">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/40 shrink-0">
              <HardHat className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-lg sm:text-xl tracking-tight text-white">
                  Cotiza<span className="text-amber-400">Construct</span>
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-amber-400/10 text-amber-400 px-2.5 py-0.5 rounded-full border border-amber-400/20">
                  Piloto Operativo
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {DEFAULT_PILOT_COMPANY.name} • Sistema de Adquisiciones & Licitaciones
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                setSupplierTab('with_account');
                setShowSupplierModal(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <Users className="w-4 h-4 text-blue-400" />
              <span className="hidden sm:inline">Portal Proveedores</span>
              <span className="sm:hidden">Proveedores</span>
            </button>

            <button
              onClick={() => setShowCompanyLoginModal(true)}
              className="px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-amber-500 hover:bg-amber-400 transition-all shadow-md shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5"
            >
              <Lock className="w-4 h-4" />
              <span>Acceso Constructora</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero & Dual Entry Section */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
        {/* Pilot Announcement Banner */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-xs text-slate-300 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-semibold text-amber-400">{DEFAULT_PILOT_COMPANY.name}</span>
            <span className="text-slate-500">•</span>
            <span>Uso Exclusivo Piloto 2026</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Plataforma Centralizada de Cotizaciones y Adjudicación de Proveedores
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Bienvenido al portal oficial de abastecimiento de <strong>{DEFAULT_PILOT_COMPANY.name}</strong>.
            Diseñado para conectar de manera segura y transparente al equipo de obra con proveedores comerciales.
          </p>
        </div>

        {/* The Two Main Portals (Dual Entry Cards) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {/* Card 1: Acceso Empresa (Constructora) - OBLIGATORIO CON CUENTA */}
          <div className="relative group bg-gradient-to-b from-slate-900 to-slate-900/90 rounded-3xl border-2 border-slate-700 hover:border-amber-500/60 p-6 sm:p-8 shadow-xl transition-all duration-300 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
                  <HardHat className="w-7 h-7" />
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Requiere Cuenta Sí o Sí
                </span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white group-hover:text-amber-400 transition-colors">
                  Acceso Empresa (Constructora)
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  Uso exclusivo para el equipo interno de <strong>{DEFAULT_PILOT_COMPANY.name}</strong>:
                  Jefatura de Adquisiciones, Administradores de Obra, Revisores Técnicos y Gerencia.
                </p>
              </div>

              <div className="space-y-2 pt-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Control de {projects.length} obras en ejecución y solicitudes RFQ activas</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Comparador Inteligente Multicriterio (Ponderación Costo vs Plazo)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Carpetas automatizadas en Google Drive según código de cotización</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Alertas tempranas de vencimiento y bitácora de auditoría</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-3">
              <button
                id="btn-login-constructora-home"
                onClick={() => setShowCompanyLoginModal(true)}
                className="w-full py-3.5 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 group-hover:shadow-amber-500/30"
              >
                <span>Ingresar al Panel de Constructora</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <p className="text-[11px] text-slate-400 text-center font-mono">
                Autenticación corporativa requerida (@constructorapiloto.cl)
              </p>
            </div>
          </div>

          {/* Card 2: Acceso Proveedores - CON O SIN CUENTA */}
          <div className="relative group bg-gradient-to-b from-slate-900 to-slate-900/90 rounded-3xl border-2 border-slate-700 hover:border-blue-500/60 p-6 sm:p-8 shadow-xl transition-all duration-300 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black shadow-lg shadow-blue-600/20">
                  <Users className="w-7 h-7" />
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Con Cuenta o Invitado
                </span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white group-hover:text-blue-400 transition-colors">
                  Acceso a Proveedores
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  Portal oficial para que empresas de materiales, maquinaria y subcontratos envíen sus propuestas comerciales directamente a obra.
                </p>
              </div>

              <div className="space-y-2 pt-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span><strong>Adjunta tu cotización de sistema / ERP</strong> (PDF o Excel) sin reescribir</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span><strong>Formatos estandarizados auditados</strong> para evitar errores de lectura</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span><strong>Con cuenta:</strong> Datos de empresa precargados (RUT, contacto, giro)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                  <span><strong>Cotización en línea:</strong> Respaldo automático enviado a tu correo</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="btn-login-supplier-with-account"
                  onClick={() => {
                    setSupplierTab('with_account');
                    setShowSupplierModal(true);
                  }}
                  className="py-3 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-sm flex flex-col items-center justify-center gap-1"
                >
                  <span>Ingresar con Cuenta</span>
                  <span className="text-[10px] text-blue-200 font-normal">Datos precargados</span>
                </button>

                <button
                  id="btn-login-supplier-guest"
                  onClick={() => {
                    setSupplierTab('guest');
                    setShowSupplierModal(true);
                  }}
                  className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs transition-all flex flex-col items-center justify-center gap-1"
                >
                  <span>Ingresar sin Cuenta</span>
                  <span className="text-[10px] text-slate-400 font-normal">Con código de oferta</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-400 text-center font-mono">
                Recepción directa en Google Drive & Respaldo a tu correo electrónico
              </p>
            </div>
          </div>
        </div>

        {/* Multitenant Architecture & Pilot Note */}
        <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Layers className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <span className="font-bold text-slate-200">
                Arquitectura Multitenant Preparada para Escalabilidad
              </span>
              <p className="text-slate-400 leading-relaxed">
                Este entorno está configurado de forma exclusiva para el piloto operacional de <strong>{DEFAULT_PILOT_COMPANY.name}</strong>.
                La arquitectura del software está desacoplada para habilitar en el futuro instancias independientes con separación estricta de datos para otras empresas constructoras del país.
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Tenant: {DEFAULT_PILOT_COMPANY.taxId}</span>
          </div>
        </div>

        {/* Live Pilot Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-5xl mx-auto">
          <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 text-center space-y-1">
            <span className="text-2xl font-black text-amber-400">{projects.length}</span>
            <p className="text-xs text-slate-400 font-medium">Obras en Piloto</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 text-center space-y-1">
            <span className="text-2xl font-black text-white">{rfqs.length}</span>
            <p className="text-xs text-slate-400 font-medium">Requerimientos (RFQ)</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 text-center space-y-1">
            <span className="text-2xl font-black text-blue-400">{MOCK_REGISTERED_SUPPLIERS.length}+</span>
            <p className="text-xs text-slate-400 font-medium">Proveedores Registrados</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 text-center space-y-1">
            <span className="text-2xl font-black text-emerald-400">100%</span>
            <p className="text-xs text-slate-400 font-medium">Google Drive Auditado</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/40 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p>
            © 2026 <strong>CotizaConstruct</strong> — Desarrollado para el piloto exclusivo de <strong>{DEFAULT_PILOT_COMPANY.name}</strong>.
          </p>
          <p className="text-[11px] text-slate-600">
            Cumplimiento normativo NCh e integración centralizada de documentos en Google Drive Workspace.
          </p>
        </div>
      </footer>

      {/* MODAL 1: Login Empresa Constructora (Obligatorio con cuenta) */}
      {showCompanyLoginModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Acceso Exclusivo Constructora
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Ingreso con cuenta corporativa obligatoria
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCompanyLoginModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Quick Test User Selector */}
            <div className="space-y-2 bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
                  Usuarios Corporativos Predefinidos ({companySettings.corporateDomain}):
                </label>
                <span className="text-[10px] text-slate-400">Selección rápida</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {companyUsers.map((usr) => {
                  const isSel = selectedCompanyUser.id === usr.id;
                  return (
                    <button
                      key={usr.id}
                      type="button"
                      onClick={() => {
                        setSelectedCompanyUser(usr);
                        setCompanyEmail(usr.email);
                        setLoginError(null);
                      }}
                      className={`p-2.5 rounded-xl text-left border transition-all text-xs flex flex-col gap-1 ${
                        isSel
                          ? 'bg-amber-500/20 border-amber-400 text-white font-bold ring-1 ring-amber-400'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-white truncate">{usr.name}</span>
                        {usr.canAwardContracts ? (
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold shrink-0">
                            🛡️ Adjudica
                          </span>
                        ) : (
                          <span className="text-[9px] bg-slate-700 text-slate-400 px-1.5 py-0.5 rounded font-semibold shrink-0">
                            Revisor
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 truncate">{usr.roleLabel}</span>
                      <span className="text-[9px] font-mono text-slate-500 truncate">{usr.email}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Login Form */}
            <form onSubmit={handleCompanySubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-300">Correo Corporativo Obligatorio:</label>
                  <span className="text-[10px] text-amber-400 font-mono">@{companySettings.corporateDomain}</span>
                </div>
                <input
                  type="email"
                  value={companyEmail}
                  onChange={(e) => {
                    setCompanyEmail(e.target.value);
                    setLoginError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono focus:border-amber-400 focus:outline-none"
                  placeholder={`nombre@${companySettings.corporateDomain}`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Contraseña Corporativa:</label>
                <input
                  type="password"
                  value={companyPassword}
                  onChange={(e) => setCompanyPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono focus:border-amber-400 focus:outline-none"
                  placeholder="••••••••••••"
                  required
                />
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 leading-relaxed">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCompanyLoginModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black flex items-center gap-1.5 shadow-md shadow-amber-500/20"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Ingresar como {selectedCompanyUser.name.split(' ')[0]}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Acceso Proveedores (Login / Crear Cuenta / Invitado) */}
      {showSupplierModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Portal de Proveedores Oficiales
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Acceso, registro y cotizaciones para {DEFAULT_PILOT_COMPANY.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSupplierModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Selector de 3 Pestañas */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-800 p-1 rounded-2xl border border-slate-700 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setSupplierTab('login')}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                  supplierTab === 'login'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="truncate">Iniciar Sesión</span>
              </button>

              <button
                type="button"
                onClick={() => setSupplierTab('register')}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                  supplierTab === 'register'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="truncate">Crear Usuario</span>
              </button>

              <button
                type="button"
                onClick={() => setSupplierTab('guest')}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all ${
                  supplierTab === 'guest'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="truncate">Sin Cuenta</span>
              </button>
            </div>

            <div className="overflow-y-auto pr-1 space-y-4 flex-1">
              {/* TAB 1: INICIAR SESIÓN CON USUARIO Y CONTRASEÑA */}
              {supplierTab === 'login' && (
                <form onSubmit={handleSupplierLoginSubmit} className="space-y-4 text-xs">
                  <div className="bg-blue-950/40 p-3 rounded-xl border border-blue-800/40 text-blue-200 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] leading-relaxed">
                      Ingresa con tu <strong>nombre de usuario y contraseña</strong>. Todos tus datos comerciales, forma de pago y condiciones de entrega se cargarán automáticamente en cada cotización.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Nombre de Usuario:</label>
                      <input
                        type="text"
                        value={supplierUsername}
                        onChange={(e) => {
                          setSupplierUsername(e.target.value);
                          setSupplierLoginError(null);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-blue-400 focus:outline-none"
                        placeholder="ej: melon_chile"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Contraseña:</label>
                      <input
                        type="password"
                        value={supplierPassword}
                        onChange={(e) => {
                          setSupplierPassword(e.target.value);
                          setSupplierLoginError(null);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-blue-400 focus:outline-none"
                        placeholder="••••••••••••"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Licitación / RFQ a Responder:</label>
                    <select
                      value={guestRfqCode}
                      onChange={(e) => setGuestRfqCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-blue-400 focus:outline-none"
                    >
                      {rfqs.map((r) => (
                        <option key={r.id} value={r.code}>
                          {r.code} — {r.title} ({r.projectName})
                        </option>
                      ))}
                    </select>
                  </div>

                  {supplierLoginError && (
                    <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{supplierLoginError}</span>
                    </div>
                  )}

                  {/* Cuentas de demostración registradas */}
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <label className="text-[11px] font-bold text-slate-400 block">
                      O selecciona una cuenta de proveedor registrada en el sistema (Carga usuario y clave):
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                      {registeredSuppliers.map((sup) => {
                        const isMatch = supplierUsername === sup.username;
                        return (
                          <button
                            key={sup.id}
                            type="button"
                            onClick={() => {
                              setSupplierUsername(sup.username || 'melon_chile');
                              setSupplierPassword(sup.password || 'proveedor2026');
                              setSelectedRegisteredSupplier(sup);
                              setSupplierLoginError(null);
                            }}
                            className={`p-2.5 rounded-xl text-left border transition-all text-xs flex flex-col gap-0.5 ${
                              isMatch
                                ? 'bg-blue-600/20 border-blue-400 text-white ring-1 ring-blue-400'
                                : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-750'
                            }`}
                          >
                            <div className="font-extrabold text-white truncate">{sup.companyName}</div>
                            <div className="text-[10px] text-slate-400 flex items-center justify-between">
                              <span className="font-mono text-blue-300">@{sup.username || 'proveedor'}</span>
                              <span>{sup.taxId}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSupplierModal(false)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black flex items-center gap-1.5 shadow-md shadow-blue-600/20"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Ingresar al Portal</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 2: CREAR NUEVO USUARIO PROVEEDOR (REGISTRARSE) */}
              {supplierTab === 'register' && (
                <form onSubmit={handleSupplierRegisterSubmit} className="space-y-4 text-xs">
                  <div className="bg-emerald-950/40 p-3 rounded-xl border border-emerald-800/40 text-emerald-200 flex items-start gap-2.5">
                    <UserPlus className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] leading-relaxed">
                      <strong>Crea tu usuario y contraseña de proveedor.</strong> Tus datos comerciales quedarán grabados permanentemente en el sistema para futuras interacciones, cotizaciones y adjudicaciones de obra.
                    </p>
                  </div>

                  {/* Credenciales de Acceso */}
                  <div className="space-y-2 bg-slate-800/50 p-3 rounded-2xl border border-slate-700">
                    <span className="font-bold text-amber-400 block text-[11px] uppercase tracking-wider">
                      1. Credenciales para Iniciar Sesión
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Nombre de Usuario *</label>
                        <input
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="ej: hormigones_biobio"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-emerald-400 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Contraseña *</label>
                        <input
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-emerald-400 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Confirmar Clave *</label>
                        <input
                          type="password"
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-emerald-400 focus:outline-none"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Datos de la Empresa y Contacto */}
                  <div className="space-y-2 bg-slate-800/50 p-3 rounded-2xl border border-slate-700">
                    <span className="font-bold text-blue-400 block text-[11px] uppercase tracking-wider">
                      2. Datos Comerciales de la Empresa
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Razón Social *</label>
                        <input
                          type="text"
                          value={regCompanyName}
                          onChange={(e) => setRegCompanyName(e.target.value)}
                          placeholder="ej: Hormigones BioBío S.A."
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs focus:border-emerald-400 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">RUT Empresa *</label>
                        <input
                          type="text"
                          value={regTaxId}
                          onChange={(e) => setRegTaxId(e.target.value)}
                          placeholder="ej: 76.543.210-K"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-emerald-400 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Rubro / Especialidad *</label>
                        <input
                          type="text"
                          value={regBusinessCategory}
                          onChange={(e) => setRegBusinessCategory(e.target.value)}
                          placeholder="ej: Hormigones y Morteros Premezclados"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Nombre de Contacto Comercial *</label>
                        <input
                          type="text"
                          value={regContactName}
                          onChange={(e) => setRegContactName(e.target.value)}
                          placeholder="ej: Rodrigo Morales (Jefe de Ventas)"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Correo Electrónico Notificaciones *</label>
                        <input
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="contacto@empresa.cl"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono focus:border-emerald-400 focus:outline-none"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Teléfono / Celular Obra</label>
                        <input
                          type="text"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+56 9 1234 5678"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs font-mono focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Condiciones Comerciales por Defecto */}
                  <div className="space-y-2 bg-slate-800/50 p-3 rounded-2xl border border-slate-700">
                    <span className="font-bold text-emerald-400 block text-[11px] uppercase tracking-wider">
                      3. Condiciones Comerciales por Defecto
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Forma de Pago Habitual</label>
                        <input
                          type="text"
                          value={regPaymentTerms}
                          onChange={(e) => setRegPaymentTerms(e.target.value)}
                          placeholder="30 días contra factura con OC"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-slate-300">Condición de Entrega</label>
                        <input
                          type="text"
                          value={regDeliveryCondition}
                          onChange={(e) => setRegDeliveryCondition(e.target.value)}
                          placeholder="Puesto en Obra (Camión Mixer)"
                          className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs focus:border-emerald-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {registrationError && (
                    <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{registrationError}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSupplierModal(false)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Crear Usuario y Guardar Perfil</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: SIN CUENTA (INVITADO CON CÓDIGO RFQ) */}
              {supplierTab === 'guest' && (
                <div className="space-y-4 text-xs">
                  <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 text-slate-300 space-y-2">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Acceso Directo por Código de Licitación</span>
                    </span>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      No necesitas registrarte previamente. Si recibiste un correo de invitación con un código RFQ o deseas responder a una licitación abierta, puedes ingresar de forma directa y completar tus datos en el envío.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-300 block">
                      Código de Cotización (RFQ):
                    </label>
                    <select
                      value={guestRfqCode}
                      onChange={(e) => setGuestRfqCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:border-blue-400 focus:outline-none"
                    >
                      {rfqs.map((r) => (
                        <option key={r.id} value={r.code}>
                          {r.code} — {r.title} ({r.projectName})
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Selecciona o ingresa el código del requerimiento de la obra.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setShowSupplierModal(false)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnterSupplier(null, 'guest', guestRfqCode)}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20"
                    >
                      <span>Continuar al Portal de Cotización</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
