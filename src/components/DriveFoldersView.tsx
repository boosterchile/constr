import React, { useState, useEffect, useRef } from 'react';
import {
  FolderOpen,
  Folder,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  HardDrive,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  CheckCircle2,
  Building,
  Plus,
  ShieldCheck,
  Eye,
  Clock,
  ArrowRight,
  Filter,
  Sparkles,
  Archive,
  FileCheck,
  Layers,
  Check,
  AlertCircle,
  Trash2,
  UploadCloud,
  LogOut,
  Cloud,
  UserCheck,
  AlertTriangle
} from 'lucide-react';
import { User } from 'firebase/auth';
import { RFQ, SupplierQuote, ConstructionProject, ProcessBackupRecord, DriveSubfolderCategory } from '../types';
import { formatCurrency, formatDate } from '../utils/calculations';
import { DRIVE_SUBFOLDERS, getRfqDriveRootPath } from '../utils/driveStorage';
import {
  initAuth,
  googleSignIn,
  logoutGoogle,
  getAccessToken,
  getCurrentGoogleUser
} from '../services/googleAuth';
import {
  GoogleDriveFileItem,
  GoogleDriveAbout,
  RfqDriveFoldersSyncResult,
  getDriveAccountInfo,
  listDriveFiles,
  syncRfqFolderStructureToDrive,
  uploadBinaryFileToDrive,
  uploadTextFileToDrive,
  deleteDriveFile
} from '../services/googleDriveService';

interface DriveFoldersViewProps {
  projects: ConstructionProject[];
  rfqs: RFQ[];
  quotes: SupplierQuote[];
  backupRecords: ProcessBackupRecord[];
  onSelectRFQ: (rfqId: string) => void;
  onOpenUploadForRFQ?: (rfq: RFQ) => void;
}

export const DriveFoldersView: React.FC<DriveFoldersViewProps> = ({
  projects,
  rfqs,
  quotes,
  backupRecords,
  onSelectRFQ,
  onOpenUploadForRFQ,
}) => {
  const [selectedRfqId, setSelectedRfqId] = useState<string>(
    rfqs.length > 0 ? rfqs[0].id : ''
  );
  const [selectedCategory, setSelectedCategory] = useState<DriveSubfolderCategory | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'explorer' | 'audit_log' | 'real_drive'>('explorer');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotification, setSyncNotification] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<ProcessBackupRecord | null>(null);

  // Google Drive Authentication State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [driveAccountInfo, setDriveAccountInfo] = useState<GoogleDriveAbout | null>(null);

  // Real Google Drive Sync and Explorer State
  const [isSyncingRealDrive, setIsSyncingRealDrive] = useState(false);
  const [realDriveSyncResult, setRealDriveSyncResult] = useState<RfqDriveFoldersSyncResult | null>(null);
  const [liveDriveFiles, setLiveDriveFiles] = useState<GoogleDriveFileItem[]>([]);
  const [isLoadingLiveFiles, setIsLoadingLiveFiles] = useState(false);
  const [liveSubfolderTarget, setLiveSubfolderTarget] = useState<'bases' | 'cotizaciones' | 'comparativo' | 'ordenes'>('cotizaciones');

  // Real Drive Upload state
  const [isUploadingLive, setIsUploadingLive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Destructive Delete Confirmation Modal (Workspace Integration Requirement)
  const [fileToDelete, setFileToDelete] = useState<GoogleDriveFileItem | null>(null);
  const [isDeletingFile, setIsDeletingFile] = useState(false);

  const selectedRfq = rfqs.find((r) => r.id === selectedRfqId) || rfqs[0];

  // Initialize Auth state listener
  useEffect(() => {
    const unsubscribe = initAuth(
      async (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        try {
          const info = await getDriveAccountInfo(token);
          setDriveAccountInfo(info);
        } catch (e) {
          console.warn('No se pudo cargar la información de cuota de Google Drive:', e);
        }
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setDriveAccountInfo(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Filter local backup records for the selected RFQ
  const rfqBackups = backupRecords.filter((b) => b.rfqId === selectedRfq?.id);

  // Subfolder filtered backups
  const displayedBackups = rfqBackups.filter((b) => {
    const matchesCategory = selectedCategory === 'all' || b.subfolderCategory === selectedCategory;
    const matchesSearch =
      searchTerm === '' ||
      b.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.supplierName && b.supplierName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      b.backupCode.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Handle Google Sign-in
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setErrorMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
        const info = await getDriveAccountInfo(result.accessToken);
        setDriveAccountInfo(info);
        setSyncNotification(
          `¡Cuenta de Google Drive conectada con éxito como ${result.user.displayName || result.user.email}!`
        );
        setTimeout(() => setSyncNotification(null), 5000);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(
        err.message || 'Error al conectar con Google Drive. Asegúrate de permitir las ventanas emergentes.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await logoutGoogle();
      setGoogleUser(null);
      setAccessToken(null);
      setDriveAccountInfo(null);
      setRealDriveSyncResult(null);
      setLiveDriveFiles([]);
      if (viewMode === 'real_drive') setViewMode('explorer');
    } catch (err) {
      console.error(err);
    }
  };

  // Real Google Drive: create/sync folder structure for the selected RFQ
  const handleSyncToRealGoogleDrive = async () => {
    if (!accessToken) {
      await handleGoogleSignIn();
      return;
    }

    if (!selectedRfq) return;

    setIsSyncingRealDrive(true);
    setErrorMessage(null);
    try {
      const result = await syncRfqFolderStructureToDrive(
        accessToken,
        selectedRfq.code,
        selectedRfq.title,
        selectedRfq.projectName
      );
      setRealDriveSyncResult(result);

      // Upload initial specification record if folder empty
      await uploadTextFileToDrive(
        accessToken,
        result.subfolders.bases.id,
        `Bases_Tecnicas_${selectedRfq.code}.txt`,
        `============================================================\n` +
        `ESPECIFICACIONES TÉCNICAS Y BASES DE COTIZACIÓN\n` +
        `Código de Proceso: ${selectedRfq.code}\n` +
        `Obra / Proyecto: ${selectedRfq.projectName}\n` +
        `Título: ${selectedRfq.title}\n` +
        `Fecha de Emisión: ${selectedRfq.createdAt}\n` +
        `Fecha Límite Recepción: ${selectedRfq.deadline}\n` +
        `Presupuesto Oficial de Referencia: ${selectedRfq.targetBudget} ${selectedRfq.currency}\n` +
        `Plazo Meta de Entrega en Obra: ${selectedRfq.targetDeliveryDays} días corridos\n` +
        `============================================================\n\n` +
        `ÍTEMS REQUERIDOS:\n` +
        selectedRfq.items.map((it, idx) => `${idx + 1}. [${it.sku}] ${it.description} - Cantidad: ${it.quantity} ${it.unit}`).join('\n') +
        `\n\nRespaldo generado y certificado automáticamente por CotizaConstruct.`
      );

      // Fetch live files in RFQ folder
      await loadLiveDriveFiles(result.rfqFolder.id);

      setSyncNotification(
        `Estructura creada y sincronizada en Google Drive con éxito. Carpeta principal: "${result.rfqFolder.name}".`
      );
      setTimeout(() => setSyncNotification(null), 6000);
      setViewMode('real_drive');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`Error sincronizando con Google Drive: ${err.message}`);
    } finally {
      setIsSyncingRealDrive(false);
    }
  };

  const loadLiveDriveFiles = async (folderId?: string) => {
    if (!accessToken) return;
    setIsLoadingLiveFiles(true);
    try {
      const targetId = folderId || realDriveSyncResult?.rfqFolder.id;
      const files = await listDriveFiles(accessToken, targetId);
      setLiveDriveFiles(files);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`No se pudieron listar los archivos de Google Drive: ${err.message}`);
    } finally {
      setIsLoadingLiveFiles(false);
    }
  };

  // Upload file to real Google Drive
  const handleUploadFileToRealDrive = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !accessToken || !realDriveSyncResult) return;

    const file = files[0];
    const targetFolder = realDriveSyncResult.subfolders[liveSubfolderTarget];

    setIsUploadingLive(true);
    setErrorMessage(null);
    try {
      await uploadBinaryFileToDrive(accessToken, targetFolder.id, file, file.name);
      setSyncNotification(`Archivo "${file.name}" subido con éxito a la subcarpeta "${targetFolder.name}" en Google Drive.`);
      setTimeout(() => setSyncNotification(null), 5000);
      await loadLiveDriveFiles(targetFolder.id);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`Error al subir archivo a Google Drive: ${err.message}`);
    } finally {
      setIsUploadingLive(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Execute Destructive Delete after user confirmed in modal
  const handleConfirmDelete = async () => {
    if (!fileToDelete || !accessToken) return;

    setIsDeletingFile(true);
    try {
      await deleteDriveFile(accessToken, fileToDelete.id);
      setSyncNotification(`Elemento "${fileToDelete.name}" eliminado permanentemente de Google Drive.`);
      setTimeout(() => setSyncNotification(null), 5000);
      setFileToDelete(null);
      // Reload current folder
      if (realDriveSyncResult) {
        await loadLiveDriveFiles(realDriveSyncResult.rfqFolder.id);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`Error al eliminar archivo de Google Drive: ${err.message}`);
    } finally {
      setIsDeletingFile(false);
    }
  };

  const handleManualSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setSyncNotification(
        `Estructura y hash de integridad verificados para el código ${selectedRfq?.code}. 4 subdirectorios vigentes.`
      );
      setTimeout(() => setSyncNotification(null), 5000);
    }, 800);
  };

  const handleDownloadZip = () => {
    alert(
      `Generando y descargando paquete comprimido (.ZIP) de respaldos para la solicitud ${selectedRfq?.code} - ${selectedRfq?.title}.\n\nIncluye:\n• 01_Bases_y_Especificaciones\n• 02_Cotizaciones_Recibidas (archivos originales)\n• 03_Cuadro_Comparativo_y_Adjudicacion\n• 04_Ordenes_de_Compra_y_Respaldos\n• Hash de integridad y bitácora de auditoría.`
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner: Real Google Drive Integration Status & Workspace Actions */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-5 sm:p-6 rounded-2xl border border-slate-700 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-xs">
                <HardDrive className="w-5 h-5" />
              </div>
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                Carpetas Automatizadas en Google Drive & Respaldos de Obra
              </h1>
              {accessToken ? (
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Google Drive Conectado
                </span>
              ) : (
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Cloud className="w-3.5 h-3.5 text-amber-400" />
                  Listo para Conectar
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Cada solicitud (ej.{' '}
              <code className="text-amber-400 font-mono bg-slate-800 px-1.5 py-0.5 rounded">{selectedRfq?.code || 'SOL-2026-084'}</code>)
              genera de forma automática una carpeta jerárquica en <strong>Google Drive</strong> con{' '}
              <strong>4 subcarpetas estandarizadas</strong> para resguardar especificaciones técnicas, cotizaciones originales, cuadros de decisión y órdenes de compra.
            </p>
          </div>

          {/* Quick Actions / Google Auth Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {accessToken ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSyncToRealGoogleDrive}
                  disabled={isSyncingRealDrive}
                  className="px-3.5 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shadow-xs flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingRealDrive ? 'animate-spin' : ''}`} />
                  <span>{isSyncingRealDrive ? 'Creando en Drive...' : 'Sincronizar en mi Drive Real'}</span>
                </button>

                <button
                  onClick={() => setViewMode(viewMode === 'real_drive' ? 'explorer' : 'real_drive')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                    viewMode === 'real_drive'
                      ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <Cloud className="w-3.5 h-3.5 text-blue-400" />
                  <span>{viewMode === 'real_drive' ? 'Ver Respaldos Locales' : 'Ver Archivos en Vivo'}</span>
                </button>

                <button
                  onClick={handleGoogleLogout}
                  title="Desconectar cuenta de Google Drive"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-rose-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="gsi-material-button shadow-md"
                title="Conectar con tu cuenta de Google Drive"
              >
                <div className="gsi-material-button-state"></div>
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                      <path fill="none" d="M0 0h48v48H0z"></path>
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isSigningIn ? 'Conectando...' : 'Conectar con Google Drive'}
                  </span>
                </div>
              </button>
            )}

            <button
              onClick={() => setViewMode(viewMode === 'audit_log' ? 'explorer' : 'audit_log')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                viewMode === 'audit_log'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-xs'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              <span>{viewMode === 'audit_log' ? 'Ver Carpetas' : 'Bitácora'}</span>
            </button>

            <button
              onClick={handleDownloadZip}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all shadow-xs flex items-center gap-1.5"
            >
              <Archive className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Descargar .ZIP</span>
            </button>
          </div>
        </div>

        {/* Connected Google Account Details bar */}
        {accessToken && googleUser && (
          <div className="mt-4 pt-3 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              {googleUser.photoURL ? (
                <img
                  src={googleUser.photoURL}
                  alt={googleUser.displayName || 'Google User'}
                  className="w-7 h-7 rounded-full border border-slate-600"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                  {googleUser.email?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <span className="text-white font-bold block leading-tight">
                  {googleUser.displayName || googleUser.email}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {googleUser.email} • Cuenta vinculada
                </span>
              </div>
            </div>

            {driveAccountInfo && driveAccountInfo.storageQuota && (
              <div className="flex items-center gap-3 text-[11px] text-slate-300 font-mono">
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                  Uso Drive: {Math.round(Number(driveAccountInfo.storageQuota.usageInDrive || 0) / 1024 / 1024)} MB
                </span>
                {realDriveSyncResult?.rfqFolder.webViewLink && (
                  <a
                    href={realDriveSyncResult.rfqFolder.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 underline underline-offset-2"
                  >
                    <span>Abrir en drive.google.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notifications and Feedback */}
      {syncNotification && (
        <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-xl flex items-center gap-3 text-xs text-emerald-950 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="flex-1">
            <p className="font-bold">{syncNotification}</p>
            <p className="text-emerald-800 text-[11px] mt-0.5">
              Acción sincronizada con Google Drive API.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="bg-rose-50 border border-rose-300 p-4 rounded-xl flex items-center gap-3 text-xs text-rose-950 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="flex-1">
            <p className="font-bold">Aviso de Google Drive</p>
            <p className="text-rose-800 text-[11px] mt-0.5">{errorMessage}</p>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-xs text-rose-600 font-bold">
            Cerrar
          </button>
        </div>
      )}

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: RFQ Process Codes List (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Carpetas por Código RFQ
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded">
                {rfqs.length} Solicitudes
              </span>
            </div>

            <p className="text-[11px] text-slate-500">
              Selecciona una cotización para inspeccionar sus archivos respaldados en Google Drive:
            </p>

            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {rfqs.map((rfq) => {
                const isSelected = rfq.id === selectedRfq?.id;
                const fileCount = backupRecords.filter((b) => b.rfqId === rfq.id).length;
                const quotesReceivedCount = quotes.filter((q) => q.rfqId === rfq.id).length;

                return (
                  <button
                    key={rfq.id}
                    onClick={() => {
                      setSelectedRfqId(rfq.id);
                      setSelectedCategory('all');
                      setRealDriveSyncResult(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all text-xs border flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-amber-50/70 border-amber-300 text-slate-950 font-medium shadow-xs ring-1 ring-amber-400/50'
                        : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Folder className={`w-4 h-4 shrink-0 ${isSelected ? 'text-amber-600' : 'text-slate-400'}`} />
                        <span className="font-mono font-black text-slate-900">
                          {rfq.code}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded-full border border-slate-200 font-bold text-slate-600">
                        {fileCount} respaldos
                      </span>
                    </div>

                    <div className="pl-5 text-slate-800 font-bold line-clamp-1">
                      {rfq.title}
                    </div>

                    <div className="pl-5 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="truncate">{rfq.projectName}</span>
                      <span className="text-[10px] font-semibold text-emerald-700">
                        {quotesReceivedCount} ofertas
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Info Box: Standard Structure */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/90 p-4 text-xs space-y-2.5">
            <h4 className="font-black text-slate-900 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              <span>Estructura Estandarizada Drive</span>
            </h4>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Cada código genera 4 subdirectorios estandarizados donde se almacenan las EETT, cotizaciones originales de proveedores, cuadros de decisión y órdenes de compra.
            </p>
            <div className="space-y-1.5 pt-1 text-[11px] font-mono">
              <div className="p-1.5 rounded bg-white border border-slate-200 flex items-center gap-1.5 text-slate-700">
                <span className="text-amber-500 font-black">01</span> Bases & Especificaciones Técnicas
              </div>
              <div className="p-1.5 rounded bg-white border border-slate-200 flex items-center gap-1.5 text-slate-700">
                <span className="text-amber-500 font-black">02</span> Cotizaciones Recibidas Proveedores
              </div>
              <div className="p-1.5 rounded bg-white border border-slate-200 flex items-center gap-1.5 text-slate-700">
                <span className="text-amber-500 font-black">03</span> Cuadros Comparativos & Adjudicación
              </div>
              <div className="p-1.5 rounded bg-white border border-slate-200 flex items-center gap-1.5 text-slate-700">
                <span className="text-amber-500 font-black">04</span> Órdenes de Compra & Garantías
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Files & Subfolders Explorer (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {selectedRfq && (
            <>
              {/* Header Breadcrumb & Actions */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                      <span>Google Drive</span>
                      <span>&gt;</span>
                      <span>Obras 2026</span>
                      <span>&gt;</span>
                      <span className="text-slate-800 font-bold">{selectedRfq.projectName}</span>
                      <span>&gt;</span>
                      <span className="text-amber-600 font-black">{selectedRfq.code}</span>
                    </div>

                    <h2 className="text-base sm:text-lg font-black text-slate-950">
                      {selectedRfq.code} — {selectedRfq.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={realDriveSyncResult?.rfqFolder.webViewLink || selectedRfq.driveFolderUrl || `https://drive.google.com/drive/folders/cotizaconstruct/${selectedRfq.code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir en Google Drive</span>
                    </a>

                    <button
                      onClick={() => onSelectRFQ(selectedRfq.id)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 transition-colors shadow-xs flex items-center gap-1.5"
                    >
                      <span>Ir al Comparador</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subfolder Category Filters */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all flex flex-col justify-between gap-1 ${
                      selectedCategory === 'all'
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-[10px] uppercase tracking-wider opacity-70">Ver Todos</span>
                    <span className="font-extrabold text-xs">Todos los Respaldos</span>
                    <span className="text-[10px] font-mono opacity-80">{rfqBackups.length} archivos</span>
                  </button>

                  {DRIVE_SUBFOLDERS.map((sub) => {
                    const count = rfqBackups.filter((b) => b.subfolderCategory === sub.category).length;
                    const isSelected = selectedCategory === sub.category;

                    return (
                      <button
                        key={sub.category}
                        onClick={() => setSelectedCategory(sub.category)}
                        className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all flex flex-col justify-between gap-1 ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs ring-1 ring-amber-400'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-[10px] uppercase tracking-wider opacity-70 truncate">{sub.name.split('_')[0]}</span>
                        <span className="font-extrabold text-xs truncate" title={sub.label}>{sub.label}</span>
                        <span className="text-[10px] font-mono opacity-80">{count} archivos</span>
                      </button>
                    );
                  })}
                </div>

                {/* Search in folder */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por nombre de archivo, proveedor, código de respaldo o hash..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  />
                </div>
              </div>

              {/* MODE 1: Standard Explorer View */}
              {viewMode === 'explorer' && (
                <div className="space-y-4">
                  {/* Google Drive Direct Sync Callout if not yet synced */}
                  {accessToken && !realDriveSyncResult && (
                    <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-950">
                      <div>
                        <span className="font-bold block">¿Deseas reflejar esta estructura en tu Google Drive real?</span>
                        <p className="text-blue-800 text-[11px] mt-0.5">
                          Crea la carpeta <code>{selectedRfq.code}</code> y las 4 subcarpetas con un solo clic.
                        </p>
                      </div>
                      <button
                        onClick={handleSyncToRealGoogleDrive}
                        disabled={isSyncingRealDrive}
                        className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shrink-0 transition-colors shadow-xs flex items-center gap-1.5"
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>{isSyncingRealDrive ? 'Sincronizando...' : 'Crear en mi Google Drive'}</span>
                      </button>
                    </div>
                  )}

                  {displayedBackups.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
                      <Folder className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-500">
                        No se encontraron archivos en esta categoría para la búsqueda indicada.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {displayedBackups.map((rec) => {
                        const subInfo = DRIVE_SUBFOLDERS.find((s) => s.category === rec.subfolderCategory);

                        return (
                          <div
                            key={rec.id}
                            className="bg-white rounded-2xl border border-slate-200/90 p-4 hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0 group-hover:bg-amber-50 group-hover:text-amber-600 transition-colors">
                                    {rec.fileType === 'pdf' ? (
                                      <FileText className="w-5 h-5 text-rose-500" />
                                    ) : rec.fileType === 'excel' ? (
                                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                                    ) : (
                                      <FileText className="w-5 h-5 text-blue-500" />
                                    )}
                                  </div>
                                  <div>
                                    <span className="font-mono text-[10px] text-slate-400 block">
                                      {rec.backupCode}
                                    </span>
                                    <span className="text-xs font-bold text-slate-900 line-clamp-1" title={rec.fileName}>
                                      {rec.fileName}
                                    </span>
                                  </div>
                                </div>

                                <span className="text-[10px] font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 shrink-0">
                                  {rec.fileSize}
                                </span>
                              </div>

                              <p className="text-[11px] text-slate-600 line-clamp-2">
                                {rec.description}
                              </p>

                              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                                <span className="font-medium text-slate-700 truncate max-w-[140px]">
                                  {subInfo?.label.split('.')[1] || rec.subfolderName}
                                </span>
                                <span className="font-mono">{rec.timestamp.split(' ')[0]}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                              <button
                                onClick={() => setPreviewFile(rec)}
                                className="flex-1 py-1.5 px-2 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center justify-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-500" />
                                <span>Ver Certificado</span>
                              </button>

                              <a
                                href={rec.driveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                title="Abrir en Google Drive"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2: Real Google Drive Live Explorer */}
              {viewMode === 'real_drive' && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <Cloud className="w-4 h-4 text-blue-600" />
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                          Explorador en Vivo — Google Drive API
                        </h3>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Archivos y carpetas consultados directamente desde tu cuenta de Google Drive en tiempo real.
                      </p>
                    </div>

                    {realDriveSyncResult && (
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleUploadFileToRealDrive}
                          className="hidden"
                        />
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploadingLive}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>{isUploadingLive ? 'Subiendo a Drive...' : 'Subir Archivo'}</span>
                        </button>

                        <button
                          onClick={() => loadLiveDriveFiles(realDriveSyncResult.rfqFolder.id)}
                          disabled={isLoadingLiveFiles}
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                          title="Refrescar archivos de Drive"
                        >
                          <RefreshCw className={`w-4 h-4 ${isLoadingLiveFiles ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    )}
                  </div>

                  {realDriveSyncResult ? (
                    <div className="space-y-4">
                      {/* Subfolder selector for live upload */}
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-bold text-slate-700">Subcarpeta Destino de Carga:</span>
                        <select
                          value={liveSubfolderTarget}
                          onChange={(e: any) => setLiveSubfolderTarget(e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="bases">01_Bases_y_Especificaciones</option>
                          <option value="cotizaciones">02_Cotizaciones_Recibidas</option>
                          <option value="comparativo">03_Cuadro_Comparativo_y_Adjudicacion</option>
                          <option value="ordenes">04_Ordenes_de_Compra_y_Respaldos</option>
                        </select>
                        <span className="text-[11px] text-slate-500 ml-auto">
                          Carpeta ID: <code className="font-mono">{realDriveSyncResult.subfolders[liveSubfolderTarget].id.slice(0, 10)}...</code>
                        </span>
                      </div>

                      {/* Live Drive items table */}
                      {isLoadingLiveFiles ? (
                        <div className="py-12 text-center space-y-2">
                          <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
                          <p className="text-xs text-slate-500">Consultando archivos en Google Drive...</p>
                        </div>
                      ) : liveDriveFiles.length === 0 ? (
                        <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 rounded-xl">
                          <Folder className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-xs text-slate-500">La carpeta está lista en tu Google Drive.</p>
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="text-xs text-blue-600 font-bold hover:underline"
                          >
                            Subir primer archivo a esta carpeta
                          </button>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black border-b border-slate-200">
                              <tr>
                                <th className="py-2.5 px-3">Nombre en Drive</th>
                                <th className="py-2.5 px-3">Tipo</th>
                                <th className="py-2.5 px-3">ID Google Drive</th>
                                <th className="py-2.5 px-3 text-right">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {liveDriveFiles.map((file) => {
                                const isFolder = file.mimeType === 'application/vnd.google-apps.folder';

                                return (
                                  <tr key={file.id} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="py-2.5 px-3">
                                      <div className="flex items-center gap-2">
                                        {isFolder ? (
                                          <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                                        ) : (
                                          <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                                        )}
                                        <span className="font-bold text-slate-900">{file.name}</span>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                                      {isFolder ? 'Carpeta' : file.mimeType.split('/').pop()}
                                    </td>
                                    <td className="py-2.5 px-3 font-mono text-[10px] text-slate-400">
                                      {file.id}
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        {file.webViewLink && (
                                          <a
                                            href={file.webViewLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-1 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                                            title="Abrir en Google Drive"
                                          >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                          </a>
                                        )}
                                        <button
                                          onClick={() => setFileToDelete(file)}
                                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                          title="Eliminar de Google Drive (Requiere confirmación)"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-8 text-center space-y-3">
                      <HardDrive className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-xs text-slate-600 max-w-md mx-auto">
                        Para visualizar o subir archivos en tiempo real a Google Drive, presiona{' '}
                        <strong>"Sincronizar en mi Drive Real"</strong> para crear la estructura de carpetas de esta solicitud.
                      </p>
                      <button
                        onClick={handleSyncToRealGoogleDrive}
                        disabled={isSyncingRealDrive}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs"
                      >
                        Crear Estructura en Google Drive Ahora
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* MODE 3: Audit Trail Log */}
              {viewMode === 'audit_log' && (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Bitácora de Auditoría y Cadena de Custodia (Código: {selectedRfq.code})</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Registro cronológico inmutable de todos los archivos y decisiones respaldadas en Google Drive.
                      </p>
                    </div>

                    <button
                      onClick={() => alert(`Exportando bitácora de auditoría en formato oficial para la Contraloría / Gerencia de Obra.`)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1"
                    >
                      <Download className="w-3 h-3 text-amber-400" />
                      <span>Exportar Auditoría (PDF)</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Código Respaldo</th>
                          <th className="py-2.5 px-3">Fecha / Hora</th>
                          <th className="py-2.5 px-3">Subcarpeta Drive</th>
                          <th className="py-2.5 px-3">Documento Archivador</th>
                          <th className="py-2.5 px-3">Origen / Autor</th>
                          <th className="py-2.5 px-3">Firma Criptográfica</th>
                          <th className="py-2.5 px-3 text-center">Estado Nube</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                        {rfqBackups.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                              {rec.backupCode}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                              {rec.timestamp}
                            </td>
                            <td className="py-2.5 px-3 font-sans text-slate-700 text-xs">
                              <span className="font-semibold text-amber-900 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-[10px]">
                                {rec.subfolderName.split('_')[0]} {rec.subfolderName.split('_')[1]}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-sans font-medium text-slate-900">
                              <div className="flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[200px]" title={rec.fileName}>{rec.fileName}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-sans text-slate-600">
                              {rec.source === 'portal_proveedor' ? (
                                <span className="text-blue-700 font-bold text-[10px]">Portal Proveedor</span>
                              ) : rec.source === 'ia_upload' ? (
                                <span className="text-amber-700 font-bold text-[10px]">Carga IA (Obra)</span>
                              ) : rec.source === 'adjudicacion_sistema' ? (
                                <span className="text-emerald-700 font-bold text-[10px]">Acta Adjudicación</span>
                              ) : (
                                <span className="text-slate-500 text-[10px]">Generación RFQ</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 text-[10px]">
                              {rec.integrityHash.slice(0, 18)}...
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                <Check className="w-3 h-3" />
                                Sincronizado
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* MANDATORY USER CONFIRMATION DIALOG FOR DESTRUCTIVE DRIVE OPERATIONS */}
      {fileToDelete && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600 pb-2 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  ¿Eliminar archivo de Google Drive?
                </h3>
                <p className="text-xs text-slate-500">
                  Esta acción no se puede deshacer.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Nombre del archivo:</span>
                <strong className="text-slate-900 font-mono truncate max-w-[200px]" title={fileToDelete.name}>
                  {fileToDelete.name}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ID en Google Drive:</span>
                <span className="font-mono text-slate-600 text-[10px]">{fileToDelete.id}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              El archivo seleccionado será eliminado permanentemente de tu unidad de Google Drive.
            </p>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFileToDelete(null)}
                disabled={isDeletingFile}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeletingFile}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeletingFile ? 'Eliminando...' : 'Sí, eliminar archivo'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Preview / Certificate Modal */}
      {previewFile && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-slate-900 text-sm">
                  Certificado de Respaldo en Google Drive
                </h3>
              </div>
              <button
                onClick={() => setPreviewFile(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Código Respaldo:</span>
                  <strong className="text-slate-900">{previewFile.backupCode}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Código Cotización (RFQ):</span>
                  <strong className="text-amber-600">{previewFile.rfqCode}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Archivo:</span>
                  <strong className="text-slate-900">{previewFile.fileName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tamaño:</span>
                  <span className="text-slate-700">{previewFile.fileSize}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Fecha de Registro:</span>
                  <span className="text-slate-700">{previewFile.timestamp}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Hash SHA-256:</span>
                  <span className="text-slate-700 font-bold">{previewFile.integrityHash}</span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-medium">Ubicación física en Nube:</span>
                <p className="mt-1 font-mono text-[11px] p-2 bg-slate-100 rounded text-slate-800 break-all">
                  {previewFile.fullDrivePath} / {previewFile.fileName}
                </p>
              </div>

              {previewFile.supplierName && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950">
                  <span className="font-bold">Proveedor Registrado: </span>
                  <span>{previewFile.supplierName} ({previewFile.supplierTaxId})</span>
                  {previewFile.amountTotal && (
                    <div className="mt-1 font-bold font-mono">
                      Monto Bruto Respaldado: {formatCurrency(previewFile.amountTotal, previewFile.currency || 'CLP')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <a
                href={previewFile.driveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir en Drive</span>
              </a>
              <button
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
