import React, { useState } from 'react';
import {
  MOCK_PROJECTS,
  MOCK_RFQS,
  MOCK_QUOTES,
  MOCK_HISTORICAL_PRICES,
  MOCK_CONSTRUCTION_USERS,
  DEFAULT_COMPANY_SETTINGS,
  MOCK_REGISTERED_SUPPLIERS
} from './data/mockData';
import {
  RFQ,
  SupplierQuote,
  HistoricalPrice,
  ConstructionProject,
  PlatformRoleMode,
  ProcessBackupRecord,
  ConstructionCompanyUser,
  RegisteredSupplierProfile,
  SupplierAuthMode,
  AppViewMode,
  CompanySettings
} from './types';
import {
  buildInitialProcessBackups,
  createInitialRfqBackups,
  createQuoteBackupRecord,
  createAdjudicationBackupRecord
} from './utils/driveStorage';
import { HomePortalView } from './components/HomePortalView';
import { Navbar, MainNavTab } from './components/Navbar';
import { AlertBanner } from './components/AlertBanner';
import { DashboardStats } from './components/DashboardStats';
import { RFQListView } from './components/RFQListView';
import { QuoteComparisonView } from './components/QuoteComparisonView';
import { HistoricalPricesView } from './components/HistoricalPricesView';
import { SupplierPortalView } from './components/SupplierPortalView';
import { DriveFoldersView } from './components/DriveFoldersView';
import { ReceivedQuotesInboxView } from './components/ReceivedQuotesInboxView';
import { SupplierInvitationModal } from './components/SupplierInvitationModal';
import { UploadModal } from './components/UploadModal';
import { NewRFQModal } from './components/NewRFQModal';
import { CompanySettingsModal } from './components/CompanySettingsModal';
import { SupplierSettingsModal } from './components/SupplierSettingsModal';
import {
  Bell,
  Clock,
  ArrowRight,
  X,
  Building,
  ShieldCheck,
  FolderOpen
} from 'lucide-react';
import { formatCurrency, formatDate } from './utils/calculations';

export default function App() {
  const [projects, setProjects] = useState<ConstructionProject[]>(MOCK_PROJECTS);
  const [rfqs, setRfqs] = useState<RFQ[]>(MOCK_RFQS);
  const [quotes, setQuotes] = useState<SupplierQuote[]>(MOCK_QUOTES);
  const [historicalPrices, setHistoricalPrices] = useState<HistoricalPrice[]>(MOCK_HISTORICAL_PRICES);
  const [backupRecords, setBackupRecords] = useState<ProcessBackupRecord[]>(() =>
    buildInitialProcessBackups(MOCK_RFQS, MOCK_QUOTES)
  );

  // Active Role and Navigation
  const [activeView, setActiveView] = useState<AppViewMode>('home');
  const [currentUser, setCurrentUser] = useState<ConstructionCompanyUser | null>(null);
  const [currentSupplierProfile, setCurrentSupplierProfile] = useState<RegisteredSupplierProfile | null>(null);
  const [supplierAuthMode, setSupplierAuthMode] = useState<SupplierAuthMode>('guest');
  const [roleMode, setRoleMode] = useState<PlatformRoleMode>('constructora');
  const [activeTab, setActiveTab] = useState<MainNavTab>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedRfqId, setSelectedRfqId] = useState<string>(MOCK_RFQS[0].id);

  // Corporate & Supplier Management State
  const [companyUsers, setCompanyUsers] = useState<ConstructionCompanyUser[]>(MOCK_CONSTRUCTION_USERS);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(DEFAULT_COMPANY_SETTINGS);
  const [registeredSuppliers, setRegisteredSuppliers] = useState<RegisteredSupplierProfile[]>(MOCK_REGISTERED_SUPPLIERS);

  // Drive Notification Banner State
  const [driveNotification, setDriveNotification] = useState<{
    title: string;
    description: string;
    path: string;
    rfqCode: string;
  } | null>(null);

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isNewRFQOpen, setIsNewRFQOpen] = useState(false);
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);
  const [isInvitationModalOpen, setIsInvitationModalOpen] = useState(false);
  const [isCompanySettingsOpen, setIsCompanySettingsOpen] = useState(false);
  const [isSupplierSettingsOpen, setIsSupplierSettingsOpen] = useState(false);
  const [selectedRfqForInvitation, setSelectedRfqForInvitation] = useState<RFQ | null>(null);
  const [uploadTargetRfqId, setUploadTargetRfqId] = useState<string>(MOCK_RFQS[0].id);
  const [supplierPrefillCode, setSupplierPrefillCode] = useState<string | undefined>(undefined);

  // Filter RFQs and quotes by Obra/Project
  const filteredRfqs = selectedProjectId === 'all'
    ? rfqs
    : rfqs.filter((r) => r.projectId === selectedProjectId);

  // Quotes with urgent expiration (<= 3 days remaining)
  const urgentQuotes = quotes.filter((q) => q.daysRemaining <= 3);

  // Currently selected RFQ for comparison
  const currentComparisonRfq = rfqs.find((r) => r.id === selectedRfqId) || rfqs[0];
  const currentComparisonQuotes = quotes.filter((q) => q.rfqId === currentComparisonRfq?.id);

  // Handlers
  const handleLoginCompany = (user: ConstructionCompanyUser) => {
    setCurrentUser(user);
    setRoleMode('constructora');
    setActiveTab('dashboard');
    setActiveView('workspace');
  };

  const handleEnterSupplier = (
    supplier: RegisteredSupplierProfile | null,
    mode: SupplierAuthMode,
    rfqCode?: string
  ) => {
    setCurrentSupplierProfile(supplier);
    setSupplierAuthMode(mode);
    if (rfqCode) {
      setSupplierPrefillCode(rfqCode);
      const target = rfqs.find((r) => r.code === rfqCode);
      if (target) setSelectedRfqId(target.id);
    }
    setRoleMode('proveedor');
    setActiveTab('portal');
    setActiveView('workspace');
  };

  const handleRegisterSupplier = (newSupplier: RegisteredSupplierProfile) => {
    setRegisteredSuppliers((prev) => [newSupplier, ...prev]);
    setCurrentSupplierProfile(newSupplier);
  };

  const handleUpdateSupplierProfile = (updated: RegisteredSupplierProfile) => {
    setRegisteredSuppliers((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
    setCurrentSupplierProfile(updated);
  };

  const handleLogoutCompany = () => {
    setCurrentUser(null);
    setActiveView('home');
  };

  const handleGoToHome = () => {
    setActiveView('home');
  };

  const handleSelectRFQ = (rfqId: string) => {
    setSelectedRfqId(rfqId);
    setActiveTab('comparador');
  };

  const handleUploadForRFQ = (rfq: RFQ) => {
    setUploadTargetRfqId(rfq.id);
    setIsUploadOpen(true);
  };

  const handleQuoteAnalyzed = (newQuote: SupplierQuote, rfqId: string) => {
    const targetRfq = rfqs.find((r) => r.id === rfqId) || currentComparisonRfq;
    const updatedQuote: SupplierQuote = {
      ...newQuote,
      file: {
        ...newQuote.file,
        drivePath: `${targetRfq.driveFolderPath}/02_Cotizaciones_Recibidas/${newQuote.file.name}`,
      },
    };

    setQuotes((prev) => [updatedQuote, ...prev]);
    setSelectedRfqId(rfqId);

    if (targetRfq) {
      const backupRec = createQuoteBackupRecord(updatedQuote, targetRfq);
      setBackupRecords((prev) => [backupRec, ...prev]);
      setDriveNotification({
        title: `Respaldo Automático en Google Drive`,
        description: `La cotización de ${updatedQuote.supplierName} (${updatedQuote.file.name}) fue archivada en la carpeta del proceso.`,
        path: `${targetRfq.code} / 02_Cotizaciones_Recibidas`,
        rfqCode: targetRfq.code,
      });
      setTimeout(() => setDriveNotification(null), 6000);
    }

    if (newQuote.submissionSource !== 'portal_web') {
      setRoleMode('constructora');
      setActiveTab('inbox');
    }
  };

  const handleCreateRFQ = (newRFQ: RFQ) => {
    setRfqs((prev) => [newRFQ, ...prev]);
    setSelectedRfqId(newRFQ.id);
    const initialBackups = createInitialRfqBackups(newRFQ);
    setBackupRecords((prev) => [...initialBackups, ...prev]);
    setDriveNotification({
      title: `Carpeta y Respaldos Creados en Google Drive`,
      description: `Se inicializó la carpeta ${newRFQ.code} con 4 subdirectorios y los respaldos de bases técnicas.`,
      path: newRFQ.driveFolderPath,
      rfqCode: newRFQ.code,
    });
    setTimeout(() => setDriveNotification(null), 6000);
    setActiveTab('dashboard');
  };

  const handleAddHistoricalPrice = (newPrice: HistoricalPrice) => {
    setHistoricalPrices((prev) => [newPrice, ...prev]);
  };

  const handleAdjudicateQuote = (quoteId: string) => {
    // Mark RFQ as adjudicated
    setRfqs((prev) =>
      prev.map((r) =>
        r.id === selectedRfqId ? { ...r, status: 'adjudicada' } : r
      )
    );

    const winningQuote = quotes.find((q) => q.id === quoteId);
    if (winningQuote && currentComparisonRfq) {
      const adjBackups = createAdjudicationBackupRecord(winningQuote, currentComparisonRfq);
      setBackupRecords((prev) => [...adjBackups, ...prev]);
      setDriveNotification({
        title: `Acta de Adjudicación Respaldada en Drive`,
        description: `Se archivaron el Acta Oficial y la Matriz Comparativa para ${winningQuote.supplierName} en 03_Cuadro_Comparativo_y_Adjudicacion.`,
        path: `${currentComparisonRfq.code} / 03_Cuadro_Comparativo_y_Adjudicacion`,
        rfqCode: currentComparisonRfq.code,
      });
      setTimeout(() => setDriveNotification(null), 7000);
    }
  };

  const handleOpenDriveFolder = (drivePath: string) => {
    setActiveTab('drive');
  };

  const handleOpenInvitationModal = (rfq: RFQ) => {
    setSelectedRfqForInvitation(rfq);
    setIsInvitationModalOpen(true);
  };

  const handleOpenPortalWithCode = (rfq: RFQ) => {
    setSupplierPrefillCode(rfq.code);
    setRoleMode('proveedor');
    setActiveTab('portal');
    setIsInvitationModalOpen(false);
  };

  const handleViewInbox = (rfqId: string) => {
    setSelectedRfqId(rfqId);
    setActiveTab('inbox');
  };

  // HOME VIEW ENTRY POINT
  if (activeView === 'home') {
    return (
      <HomePortalView
        rfqs={rfqs}
        projects={projects}
        companyUsers={companyUsers}
        companySettings={companySettings}
        registeredSuppliers={registeredSuppliers}
        onLoginCompany={handleLoginCompany}
        onEnterSupplier={handleEnterSupplier}
        onRegisterSupplier={handleRegisterSupplier}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Top Navbar */}
      <Navbar
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={setSelectedProjectId}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab === 'portal') {
            // Keep current role
          } else {
            setRoleMode('constructora');
          }
        }}
        roleMode={roleMode}
        onRoleModeChange={(mode) => {
          if (mode === 'constructora' && !currentUser) {
            // Empresa access requires account sí o sí
            setActiveView('home');
            return;
          }
          setRoleMode(mode);
          if (mode === 'proveedor') {
            setActiveTab('portal');
          } else if (activeTab === 'portal') {
            setActiveTab('dashboard');
          }
        }}
        urgentAlertsCount={urgentQuotes.length}
        totalReceivedQuotesCount={quotes.length}
        currentUser={currentUser}
        currentSupplier={currentSupplierProfile}
        supplierAuthMode={supplierAuthMode}
        onGoToHome={handleGoToHome}
        onLogoutCompany={handleLogoutCompany}
        onOpenUpload={() => {
          setUploadTargetRfqId(selectedRfqId || rfqs[0]?.id);
          setIsUploadOpen(true);
        }}
        onOpenNewRFQ={() => setIsNewRFQOpen(true)}
        onOpenAlerts={() => setIsAlertsModalOpen(true)}
        onOpenCompanySettings={() => setIsCompanySettingsOpen(true)}
        onOpenSupplierSettings={() => setIsSupplierSettingsOpen(true)}
      />

      {/* Expiration Alert Banner (only in constructora mode) */}
      {roleMode === 'constructora' && (
        <AlertBanner
          urgentQuotes={urgentQuotes}
          rfqs={rfqs}
          onSelectRFQ={handleSelectRFQ}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Role Mode = Proveedor (Restricted Portal) */}
        {roleMode === 'proveedor' || activeTab === 'portal' ? (
          <SupplierPortalView
            rfqs={rfqs}
            projects={projects}
            initialRfqCode={supplierPrefillCode || currentComparisonRfq?.code}
            supplierProfile={currentSupplierProfile}
            supplierAuthMode={supplierAuthMode}
            onQuoteSubmitted={handleQuoteAnalyzed}
            onOpenUploadModal={() => setIsUploadOpen(true)}
            onBackToConstructora={() => {
              if (!currentUser) {
                setActiveView('home');
              } else {
                setRoleMode('constructora');
                setActiveTab('dashboard');
              }
            }}
            onBackToHome={handleGoToHome}
            onSwitchSupplierMode={(mode) => setSupplierAuthMode(mode)}
          />
        ) : (
          <>
            {/* TAB 1: Solicitudes (RFQ) Dashboard */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* KPI Metrics */}
                <DashboardStats
                  rfqs={filteredRfqs}
                  quotes={quotes}
                  urgentCount={urgentQuotes.length}
                />

                {/* List of RFQs */}
                <RFQListView
                  rfqs={filteredRfqs}
                  quotes={quotes}
                  onSelectRFQ={handleSelectRFQ}
                  onUploadForRFQ={handleUploadForRFQ}
                  onOpenNewRFQ={() => setIsNewRFQOpen(true)}
                  onOpenDriveFolder={handleOpenDriveFolder}
                  onInviteSuppliers={handleOpenInvitationModal}
                  onViewInbox={handleViewInbox}
                />
              </div>
            )}

            {/* TAB 2 / Step 3: Inbox de Cotizaciones Recibidas */}
            {activeTab === 'inbox' && (
              <ReceivedQuotesInboxView
                rfqs={filteredRfqs}
                quotes={quotes}
                selectedRfqId={selectedRfqId}
                onSelectRfq={setSelectedRfqId}
                onOpenComparison={(rfqId) => {
                  setSelectedRfqId(rfqId);
                  setActiveTab('comparador');
                }}
                onOpenInvitationModal={handleOpenInvitationModal}
                onOpenUploadModal={(rfqId) => {
                  setUploadTargetRfqId(rfqId);
                  setIsUploadOpen(true);
                }}
                onOpenSupplierPortal={handleOpenPortalWithCode}
                onOpenDriveFolder={handleOpenDriveFolder}
              />
            )}

            {/* TAB 3 / Step 4: Matriz Comparativa & Decisión */}
            {activeTab === 'comparador' && currentComparisonRfq && (
              <QuoteComparisonView
                rfq={currentComparisonRfq}
                quotes={currentComparisonQuotes}
                historicalPrices={historicalPrices}
                currentUser={currentUser}
                companySettings={companySettings}
                users={companyUsers}
                onSwitchUser={(user) => setCurrentUser(user)}
                onBack={() => setActiveTab('inbox')}
                onUploadMore={() => {
                  setUploadTargetRfqId(currentComparisonRfq.id);
                  setIsUploadOpen(true);
                }}
                onOpenDriveFolder={handleOpenDriveFolder}
                onAdjudicateQuote={handleAdjudicateQuote}
                onNavigateWorkflowStep={(step) => {
                  if (step === 1) setActiveTab('dashboard');
                  if (step === 2 && currentComparisonRfq) handleOpenInvitationModal(currentComparisonRfq);
                  if (step === 3) setActiveTab('inbox');
                }}
              />
            )}

            {/* TAB: Precios Históricos */}
            {activeTab === 'historico' && (
              <HistoricalPricesView
                historicalPrices={historicalPrices}
                onAddHistoricalPrice={handleAddHistoricalPrice}
              />
            )}

            {/* TAB: Carpetas Google Drive */}
            {activeTab === 'drive' && (
              <DriveFoldersView
                projects={projects}
                rfqs={filteredRfqs}
                quotes={quotes}
                backupRecords={backupRecords}
                onSelectRFQ={handleSelectRFQ}
                onOpenUploadForRFQ={handleUploadForRFQ}
              />
            )}
          </>
        )}
      </main>

      {/* Automated Drive Notification Floating Toast */}
      {driveNotification && (
        <div className="fixed bottom-5 right-5 max-w-md bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 z-50 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 font-bold">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div className="flex-1 space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-amber-400 font-bold">{driveNotification.title}</strong>
              <button
                onClick={() => setDriveNotification(null)}
                className="text-slate-400 hover:text-white p-0.5"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-300 text-[11px] leading-snug">
              {driveNotification.description}
            </p>
            <div className="flex items-center justify-between pt-1">
              <span className="font-mono text-[10px] text-slate-400 truncate max-w-[200px]">
                {driveNotification.path}
              </span>
              <button
                onClick={() => {
                  const target = rfqs.find((r) => r.code === driveNotification.rfqCode);
                  if (target) setSelectedRfqId(target.id);
                  setActiveTab('drive');
                  setDriveNotification(null);
                }}
                className="text-amber-400 hover:text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0"
              >
                <span>Ver en Drive</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Invitation Modal (Paso 2) */}
      <SupplierInvitationModal
        isOpen={isInvitationModalOpen}
        onClose={() => setIsInvitationModalOpen(false)}
        rfq={selectedRfqForInvitation || currentComparisonRfq}
        onOpenPortalWithCode={handleOpenPortalWithCode}
      />

      {/* Expiration Alerts Detail Modal */}
      {isAlertsModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Alertas Críticas de Vencimiento de Ofertas
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ofertas que expiran en las próximas 72 horas.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAlertsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {urgentQuotes.map((q) => {
                const rfq = rfqs.find((r) => r.id === q.rfqId);
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/50 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{q.supplierName}</span>
                        <span className="text-[10px] font-black uppercase bg-rose-200 text-rose-900 px-2 py-0.5 rounded">
                          {q.daysRemaining <= 0 ? 'Vence HOY' : `${q.daysRemaining} días restantes`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {rfq?.title} ({rfq?.projectName}) • Total:{' '}
                        <strong className="font-mono text-slate-900">
                          {formatCurrency(q.totalAmount, q.currency)}
                        </strong>
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setIsAlertsModalOpen(false);
                        handleSelectRFQ(q.rfqId);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1 shrink-0"
                    >
                      <span>Evaluar</span>
                      <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsAlertsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload & AI Extraction Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        rfqs={rfqs}
        projects={projects}
        defaultRfqId={uploadTargetRfqId}
        onQuoteAnalyzed={handleQuoteAnalyzed}
      />

      {/* New RFQ Modal */}
      <NewRFQModal
        isOpen={isNewRFQOpen}
        onClose={() => setIsNewRFQOpen(false)}
        projects={projects}
        onCreateRFQ={handleCreateRFQ}
      />

      {/* Company Governance & Authorization Settings Modal */}
      <CompanySettingsModal
        isOpen={isCompanySettingsOpen}
        onClose={() => setIsCompanySettingsOpen(false)}
        companySettings={companySettings}
        onUpdateCompanySettings={setCompanySettings}
        users={companyUsers}
        onUpdateUsers={setCompanyUsers}
        currentUser={currentUser}
      />

      {/* Supplier Profile Settings Modal */}
      {currentSupplierProfile && (
        <SupplierSettingsModal
          isOpen={isSupplierSettingsOpen}
          onClose={() => setIsSupplierSettingsOpen(false)}
          supplier={currentSupplierProfile}
          onUpdateSupplier={handleUpdateSupplierProfile}
          quotes={quotes.filter((q) => q.supplierName === currentSupplierProfile.companyName)}
        />
      )}
    </div>
  );
}

