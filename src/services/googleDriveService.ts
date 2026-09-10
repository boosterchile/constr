export interface GoogleDriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  iconLink?: string;
  parents?: string[];
}

export interface GoogleDriveAbout {
  user: {
    displayName: string;
    emailAddress: string;
    photoLink?: string;
  };
  storageQuota?: {
    limit?: string;
    usage?: string;
    usageInDrive?: string;
  };
}

export interface RfqDriveFoldersSyncResult {
  rootFolder: GoogleDriveFileItem;
  rfqFolder: GoogleDriveFileItem;
  subfolders: {
    bases: GoogleDriveFileItem;
    cotizaciones: GoogleDriveFileItem;
    comparativo: GoogleDriveFileItem;
    ordenes: GoogleDriveFileItem;
  };
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

/**
 * Get current Google Drive account info and quota
 */
export async function getDriveAccountInfo(accessToken: string): Promise<GoogleDriveAbout> {
  const res = await fetch(`${DRIVE_API_BASE}/about?fields=user,storageQuota`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error consultando información de Google Drive: ${res.status} ${errText}`);
  }

  return await res.json();
}

/**
 * List files inside a specific Google Drive folder or matching a query
 */
export async function listDriveFiles(
  accessToken: string,
  folderId?: string,
  pageSize = 50
): Promise<GoogleDriveFileItem[]> {
  let query = 'trashed = false';
  if (folderId) {
    query += ` and '${folderId}' in parents`;
  }

  const params = new URLSearchParams({
    q: query,
    pageSize: pageSize.toString(),
    fields: 'files(id, name, mimeType, size, modifiedTime, webViewLink, iconLink, parents)',
    orderBy: 'folder desc, name asc',
  });

  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error al listar archivos de Google Drive: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Create a folder in Google Drive
 */
export async function createDriveFolder(
  accessToken: string,
  folderName: string,
  parentFolderId?: string
): Promise<GoogleDriveFileItem> {
  const metadata: any = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };

  if (parentFolderId) {
    metadata.parents = [parentFolderId];
  }

  const res = await fetch(`${DRIVE_API_BASE}/files?fields=id,name,mimeType,webViewLink,parents`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error creando carpeta en Google Drive (${folderName}): ${res.status} ${err}`);
  }

  return await res.json();
}

/**
 * Ensures the main root folder for the app exists:
 * "CotizaConstruct - Adjudicaciones & Cotizaciones"
 */
export async function ensureAppRootFolder(accessToken: string): Promise<GoogleDriveFileItem> {
  const folderName = 'CotizaConstruct - Adjudicaciones & Cotizaciones';

  // Search if exists
  const query = `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false and 'root' in parents`;
  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,webViewLink)`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files && data.files.length > 0) {
      return data.files[0];
    }
  }

  // Create if not found
  return await createDriveFolder(accessToken, folderName);
}

/**
 * Ensures full RFQ folder structure exists in user's real Google Drive:
 * Root/
 *   └── [rfqCode] - [safeTitle]/
 *         ├── 01_Bases_y_Especificaciones
 *         ├── 02_Cotizaciones_Recibidas
 *         ├── 03_Cuadro_Comparativo_y_Adjudicacion
 *         └── 04_Ordenes_de_Compra_y_Respaldos
 */
export async function syncRfqFolderStructureToDrive(
  accessToken: string,
  rfqCode: string,
  rfqTitle: string,
  projectName?: string
): Promise<RfqDriveFoldersSyncResult> {
  // 1. Get or create root app folder
  const rootFolder = await ensureAppRootFolder(accessToken);

  // 2. Project subfolder (optional grouping) or directly RFQ folder
  const cleanTitle = rfqTitle.slice(0, 40).replace(/[\/\\:*?"<>|]/g, '').trim();
  const rfqFolderName = `${rfqCode} - ${cleanTitle}`;

  // Check if RFQ folder already exists inside root
  const rfqQuery = `name = '${rfqFolderName.replace(/'/g, "\\'")}' and '${rootFolder.id}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchRes = await fetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(rfqQuery)}&fields=files(id,name,mimeType,webViewLink)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  let rfqFolder: GoogleDriveFileItem;
  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files && data.files.length > 0) {
      rfqFolder = data.files[0];
    } else {
      rfqFolder = await createDriveFolder(accessToken, rfqFolderName, rootFolder.id);
    }
  } else {
    rfqFolder = await createDriveFolder(accessToken, rfqFolderName, rootFolder.id);
  }

  // 3. Ensure the 4 standard subfolders inside RFQ folder
  const subfolderNames = [
    { key: 'bases', name: '01_Bases_y_Especificaciones' },
    { key: 'cotizaciones', name: '02_Cotizaciones_Recibidas' },
    { key: 'comparativo', name: '03_Cuadro_Comparativo_y_Adjudicacion' },
    { key: 'ordenes', name: '04_Ordenes_de_Compra_y_Respaldos' },
  ] as const;

  // List existing subfolders inside RFQ folder
  const existingSub = await listDriveFiles(accessToken, rfqFolder.id);

  const subfoldersMap: any = {};

  for (const item of subfolderNames) {
    const found = existingSub.find((f) => f.name === item.name && f.mimeType === 'application/vnd.google-apps.folder');
    if (found) {
      subfoldersMap[item.key] = found;
    } else {
      const created = await createDriveFolder(accessToken, item.name, rfqFolder.id);
      subfoldersMap[item.key] = created;
    }
  }

  return {
    rootFolder,
    rfqFolder,
    subfolders: subfoldersMap,
  };
}

/**
 * Upload a text, markdown, HTML or JSON file to a Google Drive folder
 */
export async function uploadTextFileToDrive(
  accessToken: string,
  parentFolderId: string,
  fileName: string,
  content: string,
  mimeType = 'text/plain'
): Promise<GoogleDriveFileItem> {
  const boundary = '-------CotizaConstructBoundary' + Math.random().toString(36).substring(2);
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;

  const metadata = {
    name: fileName,
    mimeType: mimeType,
    parents: [parentFolderId],
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    content +
    closeDelim;

  const res = await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,size,modifiedTime`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartRequestBody,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error al subir archivo ${fileName} a Google Drive: ${res.status} ${err}`);
  }

  return await res.json();
}

/**
 * Upload a binary File or Blob to a Google Drive folder
 */
export async function uploadBinaryFileToDrive(
  accessToken: string,
  parentFolderId: string,
  file: File | Blob,
  fileName: string
): Promise<GoogleDriveFileItem> {
  // Step 1: Create file metadata
  const metadataRes = await fetch(`${DRIVE_API_BASE}/files?fields=id,name,mimeType,webViewLink`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: fileName,
      parents: [parentFolderId],
    }),
  });

  if (!metadataRes.ok) {
    const err = await metadataRes.text();
    throw new Error(`Error creando metadata para archivo en Google Drive: ${err}`);
  }

  const createdFile = await metadataRes.json();

  // Step 2: Upload content
  const uploadRes = await fetch(`${DRIVE_UPLOAD_BASE}/files/${createdFile.id}?uploadType=media`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });

  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`Error subiendo contenido a Google Drive: ${err}`);
  }

  return await uploadRes.json();
}

/**
 * Delete a file or folder from Google Drive
 * (Caller must ensure explicit confirmation per Workspace Integration guidelines)
 */
export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error al eliminar elemento de Google Drive: ${res.status} ${err}`);
  }
}
