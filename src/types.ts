export type RFQCategory =
  | 'materiales'
  | 'maquinaria'
  | 'subcontratos'
  | 'herramientas'
  | 'servicios';

export type PriorityLevel = 'baja' | 'media' | 'alta' | 'critica';
export type QuoteStatus = 'vigente' | 'por_vencer' | 'vencida' | 'adjudicada' | 'descartada';
export type RFQStatus = 'abierta' | 'en_evaluacion' | 'adjudicada' | 'desierta';

export interface ConstructionProject {
  id: string;
  code: string;
  name: string;
  location: string;
  manager: string;
  driveRootFolder: string;
  budget: number;
}

export interface RequestedItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  estimatedUnitPrice?: number;
  category?: RFQCategory;
}

export type RFQItem = RequestedItem;

export interface SupplierInvitation {
  id: string;
  supplierName: string;
  email: string;
  phone?: string;
  sentAt: string;
  status: 'enviada' | 'abierta' | 'cotizada';
  invitationUrl: string;
  rfqCode: string;
}

export type PlatformRoleMode = 'constructora' | 'proveedor';
export type AppViewMode = 'home' | 'workspace';
export type SupplierAuthMode = 'with_account' | 'guest';
export type SupplierSubmissionMode = 'upload_file' | 'online_form';

export interface ConstructionCompanyUser {
  id: string;
  name: string;
  email: string;
  role: 'jefe_adquisiciones' | 'administrador_obra' | 'gerente_operaciones' | 'revisor_compras' | 'administrador_sistema';
  roleLabel: string;
  avatar?: string;
  companyName: string;
  companyTaxId: string;
  canAwardContracts: boolean; // Define si tiene atribución legal/corporativa para adjudicar contratos a proveedores
  approvalLimitClp?: number; // Monto máximo de adjudicación (o indefinido si es sin límite)
  phone?: string;
  department?: string;
  isPredefined?: boolean;
}

export interface CompanySettings {
  companyName: string;
  companyTaxId: string;
  corporateDomain: string; // e.g. "constructorapiloto.cl" - solo correos con este dominio o autorizados pueden acceder
  headquartersAddress: string;
  contactPhone: string;
  minQuotesToAward: number; // e.g. 3 ofertas mínimas
  requireDoubleApprovalThreshold: number; // Monto desde el cual se requiere doble firma
  allowGuestQuotes: boolean;
  driveSyncEnabled: boolean;
}

export interface RegisteredSupplierProfile {
  id: string;
  username: string; // Nombre de usuario para login
  password?: string; // Contraseña para login
  companyName: string; // Razón Social
  taxId: string; // RUT de la empresa
  businessCategory: string; // Giro comercial
  contactName: string; // Nombre de contacto
  email: string; // Correo de contacto
  phone: string; // Teléfono
  address: string; // Dirección
  city: string; // Ciudad
  defaultPaymentTerms: string; // Condición de pago por defecto
  defaultDeliveryCondition: string; // Condición de entrega por defecto
  defaultWarranty: string; // Garantía por defecto
  hasActiveAccount: boolean;
  registeredAt?: string;
  bankAccountDetails?: string;
}

export interface RFQ {
  id: string;
  code: string;
  title: string;
  projectId: string;
  projectName: string;
  category: RFQCategory;
  priority: PriorityLevel;
  status: RFQStatus;
  targetDeliveryDays: number; // Plazo ideal requerido por la obra (días)
  budgetEstimate: number;
  currency: string;
  driveFolderPath: string;
  driveFolderUrl?: string;
  itemsRequested: RequestedItem[];
  createdAt: string;
  deadline: string;
  description?: string;
  quotesCount?: number;
  invitationsSent?: SupplierInvitation[];
}

export interface QuoteItem {
  id: string;
  itemCode?: string;
  description: string;
  matchedRequestedItemId?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  estimatedUnitPrice?: number;
  brandOrSpec?: string;
  isOptional?: boolean;
  isQuoted?: boolean;         // true = cotizado, false = no cotizado (ej. 4 de 5)
  notQuotedReason?: string;   // e.g. "Sin stock de fábrica"
}

export interface QuoteScores {
  costScore: number;       // 0-100 (100 = más económico)
  timeScore: number;       // 0-100 (100 = más rápido)
  termsScore: number;      // 0-100 (evaluación de crédito / garantía)
  globalScore: number;     // Weighted sum 0-100
  isRecommended?: boolean; // AI best choice flag
  badge?: string;          // e.g. "Mejor Opción Global" | "Menor Precio" | "Entrega Rápida"
}

export interface SupplierQuote {
  id: string;
  rfqId: string;
  supplierName: string;
  supplierTaxId: string; // RUT / Tax ID
  supplierContact?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  quoteNumber: string;
  file: {
    name: string;
    type: 'pdf' | 'excel' | 'word' | 'image';
    sizeBytes?: number;
    size?: string;
    drivePath?: string;
    previewUrl?: string;
    driveFileId?: string;
    driveUrl?: string;
  };
  issueDate?: string;       // YYYY-MM-DD
  date?: string;            // YYYY-MM-DD
  validUntil: string;       // YYYY-MM-DD
  daysRemaining: number;    // Calculated live
  deliveryDays: number;     // Plazo de entrega en días corridos/hábiles
  deliveryCondition: string;// Puesto en obra, Retiro bodega, etc.
  paymentTerms: string;     // ej. 30 días factura, 50% anticipo, etc.
  warranty: string;         // ej. 12 meses garantía técnica
  currency: string;
  priceInputMode?: 'neto' | 'bruto'; // Explícito para evitar errores de IVA
  subtotal: number;         // Neto
  shipping: number;
  taxes: number;            // 19% IVA
  totalAmount: number;      // Total Facturado (Bruto)
  items: QuoteItem[];
  scores: QuoteScores;
  status?: QuoteStatus;
  observations?: string;
  technicalCompliance?: string;
  createdAt?: string;
  submissionSource?: 'portal_web' | 'ia_upload' | 'correo';
  isPartialQuote?: boolean;
  quotedItemsCount?: number;
  totalRequestedItemsCount?: number;
  receivedAt?: string;
  validationStatus?: 'validada' | 'pendiente' | 'observada';
}

export interface HistoricalPrice {
  id: string;
  itemDescription: string;
  category: RFQCategory;
  unit: string;
  unitPrice: number;
  currency: string;
  supplierName: string;
  projectName: string;
  date: string;
  deliveryDays?: number;
  poNumber?: string; // Purchase Order reference
  sourceQuoteOrInvoice?: string;
}

export interface DriveFolderItem {
  id: string;
  name: string;
  type: 'folder' | 'pdf' | 'excel' | 'word' | 'image';
  path: string;
  size?: string;
  updatedAt: string;
  quoteId?: string;
  rfqId?: string;
  supplierName?: string;
}

export type DriveSubfolderCategory =
  | '01_bases'
  | '02_cotizaciones'
  | '03_cuadro_comparativo'
  | '04_ordenes_y_respaldos';

export interface ProcessBackupRecord {
  id: string;
  backupCode: string; // e.g. "BK-SOL-2026-084-01"
  rfqId: string;
  rfqCode: string;
  projectName: string;
  subfolderCategory: DriveSubfolderCategory;
  subfolderName: string; // e.g. "02_Cotizaciones_Recibidas"
  fullDrivePath: string;
  fileName: string;
  fileType: 'pdf' | 'excel' | 'word' | 'image' | 'certificate' | 'zip';
  fileSize: string;
  source: 'portal_proveedor' | 'ia_upload' | 'adjudicacion_sistema' | 'generacion_rfq' | 'exportacion_excel';
  supplierName?: string;
  supplierTaxId?: string;
  amountNeto?: number;
  amountTotal?: number;
  currency?: string;
  integrityHash: string;
  timestamp: string;
  status: 'respaldado_en_nube' | 'sincronizado' | 'certificado';
  description: string;
  driveUrl?: string;
}

export interface EvaluationWeights {
  costWeight: number; // e.g. 50
  timeWeight: number; // e.g. 35
  termsWeight: number; // e.g. 15
}

export interface AIAnalysisResult {
  supplierName: string;
  supplierTaxId: string;
  supplierContact: {
    name?: string;
    email?: string;
    phone?: string;
  };
  quoteNumber: string;
  issueDate: string;
  validUntil: string;
  validityDays: number;
  deliveryDays: number;
  deliveryCondition: string;
  paymentTerms: string;
  warranty: string;
  currency: string;
  subtotal: number;
  shipping: number;
  taxes: number;
  totalAmount: number;
  items: Array<{
    description: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalPrice: number;
    brandOrSpec?: string;
  }>;
  observations: string;
  technicalCompliance: string;
  executiveSummary?: string;
}
