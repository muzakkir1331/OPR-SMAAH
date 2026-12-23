/**
 * LaporPantas - Google Apps Script untuk Muat Naik OPR (PDF) ke Google Drive Sekolah
 * Sekolah Menengah Agama Al-Hasanah
 *
 * PANDUAN PEMASANGAN:
 * 1. Buka https://script.google.com dan klik "New project".
 * 2. Padam kod sedia ada dan tampal keseluruhan kod ini.
 * 3. Gantikan nilai DEFAULT_FOLDER_ID dengan ID Folder Google Drive sekolah anda
 *    (ambil bahagian hujung pautan folder: https://drive.google.com/drive/folders/ID_DI_SINI).
 * 4. Klik "Deploy" > "New deployment" > pilih jenis "Web app".
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Salin Web App URL (berakhir dengan /exec) dan tampal di Tetapan Google Drive dalam LaporPantas.
 */

var DEFAULT_FOLDER_ID = 'MASUKKAN_ID_FOLDER_GOOGLE_DRIVE_DI_SINI';

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Tiada data diterima oleh skrip.' });
    }

    var payload = JSON.parse(e.postData.contents);
    var fileName = (payload.fileName || ('OPR_' + new Date().getTime() + '.pdf')).replace(/[\\/:*?"<>|]/g, '_');
    var mimeType = payload.mimeType || 'application/pdf';
    var base64Data = payload.base64Data || '';
    var folderId = (payload.folderId || '').trim() || DEFAULT_FOLDER_ID;
    var organizeBySektor = payload.organizeBySektor !== false;
    var tahun = (payload.tahun || '').toString().trim();
    var sektor = (payload.sektor || '').toString().trim();

    if (!base64Data) {
      return jsonResponse({ ok: false, error: 'Kandungan fail PDF kosong.' });
    }

    var rootFolder;
    if (folderId && folderId !== 'MASUKKAN_ID_FOLDER_GOOGLE_DRIVE_DI_SINI') {
      rootFolder = DriveApp.getFolderById(folderId);
    } else {
      rootFolder = DriveApp.getRootFolder();
    }

    var targetFolder = rootFolder;
    if (organizeBySektor) {
      if (tahun) {
        targetFolder = getOrCreateSubfolder(targetFolder, 'OPR ' + tahun);
      }
      if (sektor) {
        targetFolder = getOrCreateSubfolder(targetFolder, sektor);
      }
    }

    var bytes = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(bytes, mimeType, fileName);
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
    return jsonResponse({
      ok: false,
      error: 'Ralat pelayan skrip: ' + (err && err.message ? err.message : String(err))
    });
  }
}

function getOrCreateSubfolder(parentFolder, name) {
  var existing = parentFolder.getFoldersByName(name);
  if (existing.hasNext()) {
    return existing.next();
  }
  return parentFolder.createFolder(name);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
