export interface DriveConfig {
  scriptUrl: string;
  folderId: string;
  organizeBySektor: boolean;
}

export interface DriveUploadResult {
  fileId: string;
  fileName: string;
  fileUrl: string;
  folderName?: string;
  folderUrl?: string;
}

const DRIVE_CONFIG_STORAGE_KEY = 'laporpantas_drive_config_v1';

const ENV_SCRIPT_URL = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_DRIVE_UPLOAD_URL || '';
const ENV_FOLDER_ID = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_DRIVE_FOLDER_ID || '';

export const APPS_SCRIPT_TEMPLATE = `var DEFAULT_FOLDER_ID = 'MASUKKAN_ID_FOLDER_GOOGLE_DRIVE_DI_SINI';

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Tiada data diterima oleh skrip.' });
    }
    var payload = JSON.parse(e.postData.contents);
    var fileName = (payload.fileName || ('OPR_' + new Date().getTime() + '.pdf')).replace(/[\\\\/:*?"<>|]/g, '_');
    var base64Data = payload.base64Data || '';
    var folderId = (payload.folderId || '').trim() || DEFAULT_FOLDER_ID;
    var organizeBySektor = payload.organizeBySektor !== false;
    var tahun = (payload.tahun || '').toString().trim();
    var sektor = (payload.sektor || '').toString().trim();

    if (!base64Data) {
      return jsonResponse({ ok: false, error: 'Kandungan fail PDF kosong.' });
    }

    var targetFolder = (folderId && folderId !== 'MASUKKAN_ID_FOLDER_GOOGLE_DRIVE_DI_SINI')
      ? DriveApp.getFolderById(folderId)
      : DriveApp.getRootFolder();

    if (organizeBySektor) {
      if (tahun) targetFolder = getOrCreateSubfolder(targetFolder, 'OPR ' + tahun);
      if (sektor) targetFolder = getOrCreateSubfolder(targetFolder, sektor);
    }

    var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), 'application/pdf', fileName);
    var file = targetFolder.createFile(blob);

    return jsonResponse({
      ok: true,
      fileId: file.getId(),
      fileName: file.getName(),
      fileUrl: file.getUrl(),
      folderName: targetFolder.getName(),
      folderUrl: targetFolder.getUrl()
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Ralat pelayan skrip: ' + (err && err.message ? err.message : String(err)) });
  }
}

function getOrCreateSubfolder(parentFolder, name) {
  var existing = parentFolder.getFoldersByName(name);
  return existing.hasNext() ? existing.next() : parentFolder.createFolder(name);
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

export function loadDriveConfig(): DriveConfig {
  try {
    const raw = localStorage.getItem(DRIVE_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          scriptUrl: typeof parsed.scriptUrl === 'string' ? parsed.scriptUrl : ENV_SCRIPT_URL,
          folderId: typeof parsed.folderId === 'string' ? parsed.folderId : ENV_FOLDER_ID,
          organizeBySektor: parsed.organizeBySektor !== false,
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    scriptUrl: ENV_SCRIPT_URL,
    folderId: ENV_FOLDER_ID,
    organizeBySektor: true,
  };
}

export function saveDriveConfig(config: DriveConfig): void {
  try {
    localStorage.setItem(DRIVE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage write errors
  }
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' || parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

export async function uploadPdfToDrive(params: {
  pdfBase64: string;
  fileName: string;
  sektor: string;
  tahun: string;
  config: DriveConfig;
}): Promise<DriveUploadResult> {
  const { pdfBase64, fileName, sektor, tahun, config } = params;
  const endpoint = config.scriptUrl.trim();

  if (!isValidAppsScriptUrl(endpoint)) {
    throw new Error(
      'URL Google Apps Script tidak sah. Pastikan URL bermula dengan https://script.google.com/macros/s/.'
    );
  }

  let response: Response;
  try {
    // Use text/plain to avoid CORS preflight (OPTIONS) which Google Apps Script does not support
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        fileName,
        mimeType: 'application/pdf',
        base64Data: pdfBase64,
        folderId: config.folderId.trim(),
        organizeBySektor: config.organizeBySektor,
        sektor,
        tahun,
      }),
    });
  } catch {
    throw new Error(
      'Tidak dapat menghubungi Google Apps Script. Pastikan sambungan internet aktif dan akses skrip ditetapkan kepada "Anyone".'
    );
  }

  if (!response.ok) {
    throw new Error(`Muat naik gagal dengan kod status ${response.status}. Sila semak tetapan Web App anda.`);
  }

  let json: Record<string, unknown>;
  try {
    json = await response.json();
  } catch {
    throw new Error(
      'Maklum balas daripada Google Apps Script bukan JSON yang sah. Pastikan deployment menggunakan kod Code.gs yang betul dan akses "Anyone".'
    );
  }

  if (!json.ok) {
    throw new Error(
      typeof json.error === 'string' && json.error
        ? json.error
        : 'Muat naik ke Google Drive gagal. Sila semak ID folder dan kebenaran Drive.'
    );
  }

  return {
    fileId: String(json.fileId || ''),
    fileName: String(json.fileName || fileName),
    fileUrl: String(json.fileUrl || ''),
    folderName: json.folderName ? String(json.folderName) : undefined,
    folderUrl: json.folderUrl ? String(json.folderUrl) : undefined,
  };
}
