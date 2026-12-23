import React, { useState, useEffect, useRef } from 'react';
import {
  APPS_SCRIPT_TEMPLATE,
  DriveConfig,
  DriveUploadResult,
  isValidAppsScriptUrl,
  saveDriveConfig,
} from '../driveService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  config: DriveConfig;
  onConfigChange: (next: DriveConfig) => void;
  suggestedFileName: string;
  sektor: string;
  tahun: string;
  isUploading: boolean;
  uploadError: string | null;
  uploadResult: DriveUploadResult | null;
  onStartUpload: () => void;
  onClearStatus: () => void;
}

const DriveUploadModal: React.FC<Props> = ({
  isOpen,
  onClose,
  config,
  onConfigChange,
  suggestedFileName,
  sektor,
  tahun,
  isUploading,
  uploadError,
  uploadResult,
  onStartUpload,
  onClearStatus,
}) => {
  const hasValidUrl = isValidAppsScriptUrl(config.scriptUrl);
  const [view, setView] = useState<'upload' | 'settings'>(hasValidUrl ? 'upload' : 'settings');
  const [draftScriptUrl, setDraftScriptUrl] = useState(config.scriptUrl);
  const [draftFolderId, setDraftFolderId] = useState(config.folderId);
  const [draftOrganize, setDraftOrganize] = useState(config.organizeBySektor);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftScriptUrl(config.scriptUrl);
    setDraftFolderId(config.folderId);
    setDraftOrganize(config.organizeBySektor);
    setFormError(null);
    setView(isValidAppsScriptUrl(config.scriptUrl) ? 'upload' : 'settings');
    window.setTimeout(() => closeBtnRef.current?.focus(), 0);
  }, [isOpen, config.scriptUrl, config.folderId, config.organizeBySektor]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isUploading, onClose]);

  if (!isOpen) return null;

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUrl = draftScriptUrl.trim();
    if (!isValidAppsScriptUrl(cleanedUrl)) {
      setFormError(
        'Masukkan URL Web App Google Apps Script yang sah (bermula dengan https://script.google.com/macros/s/).'
      );
      return;
    }

    const nextConfig: DriveConfig = {
      scriptUrl: cleanedUrl,
      folderId: draftFolderId.trim(),
      organizeBySektor: draftOrganize,
    };
    saveDriveConfig(nextConfig);
    onConfigChange(nextConfig);
    onClearStatus();
    setFormError(null);
    setView('upload');
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Clipboard fallback not critical; code remains selectable in <pre>
    }
  };

  const handleCopyLink = async () => {
    if (!uploadResult?.fileUrl) return;
    try {
      await navigator.clipboard.writeText(uploadResult.fileUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1C1917]/50"
      onMouseDown={e => {
        if (e.target === e.currentTarget && !isUploading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drive-modal-title"
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl border border-[#D6D1C7] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#ECE8E1]">
          <div>
            <h2 id="drive-modal-title" className="font-editorial text-lg font-bold text-[#1C1917]">
              Muat Naik ke Google Drive
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Simpan terus PDF laporan A4 ke folder Google Drive SMA Al-Hasanah.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            disabled={isUploading}
            aria-label="Tutup tetingkap muat naik Google Drive"
            className="shrink-0 min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-lg inline-flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-[#F5F3EF] disabled:opacity-40 transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* View Switcher when URL is already configured */}
        {hasValidUrl && (
          <div className="px-5 pt-3">
            <div
              role="tablist"
              aria-label="Bahagian Google Drive"
              className="grid grid-cols-2 gap-1 bg-[#F5F3EF] p-1 rounded-lg border border-[#ECE8E1]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === 'upload'}
                onClick={() => setView('upload')}
                disabled={isUploading}
                className={`min-h-[38px] rounded-md text-xs font-semibold transition-colors ${
                  view === 'upload'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Muat Naik Fail
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'settings'}
                onClick={() => setView('settings')}
                disabled={isUploading}
                className={`min-h-[38px] rounded-md text-xs font-semibold transition-colors ${
                  view === 'settings'
                    ? 'bg-white text-[#1E3A8A] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Tetapan Folder
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-5 space-y-4">
          {view === 'upload' && hasValidUrl ? (
            <>
              {/* Upload Target Summary */}
              <div className="rounded-xl border border-[#D6D1C7] bg-[#FAF9F7] p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-[#57534E] shrink-0">Nama Fail</span>
                  <span className="font-semibold text-[#1C1917] text-right break-all">
                    {suggestedFileName}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-[#57534E] shrink-0">Susunan Folder</span>
                  <span className="font-medium text-[#1C1917] text-right">
                    {config.organizeBySektor
                      ? `OPR ${tahun || '2027'} / ${sektor || 'UMUM'}`
                      : 'Terus dalam folder utama'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#ECE8E1]">
                  <span className="font-semibold text-[#57534E]">Sambungan</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#065F46]">
                    <span className="w-2 h-2 rounded-full bg-[#047857]" aria-hidden="true" />
                    Apps Script sedia digunakan
                  </span>
                </div>
              </div>

              {/* Error State */}
              {uploadError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B] space-y-2"
                >
                  <p className="font-semibold">{uploadError}</p>
                  <button
                    type="button"
                    onClick={() => setView('settings')}
                    className="underline font-semibold hover:text-[#7F1D1D]"
                  >
                    Semak Tetapan Google Drive
                  </button>
                </div>
              )}

              {/* Success State */}
              {uploadResult && (
                <div
                  role="status"
                  className="rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] p-4 space-y-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#065F46]">
                      Berjaya dimuat naik ke Google Drive
                    </p>
                    <p className="text-xs text-[#065F46] mt-0.5 break-all">
                      {uploadResult.fileName}
                      {uploadResult.folderName ? ` (Folder: ${uploadResult.folderName})` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {uploadResult.fileUrl && (
                      <a
                        href={uploadResult.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-xs font-semibold transition-colors"
                      >
                        <span>Buka Fail di Drive</span>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 4h5v5M16 4l-7 7M8 5H5a1 1 0 00-1 1v9a1 1 0 001 1h9a1 1 0 001-1v-3" />
                        </svg>
                      </a>
                    )}
                    {uploadResult.fileUrl && (
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#047857]/30 bg-white hover:bg-[#D1FAE5] text-[#065F46] text-xs font-semibold transition-colors"
                      >
                        {copiedLink ? 'Pautan Disalin' : 'Salin Pautan'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isUploading}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D6D1C7] bg-white hover:bg-[#F5F3EF] text-[#1C1917] text-sm font-semibold disabled:opacity-50 transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={onStartUpload}
                  disabled={isUploading}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172E6E] active:bg-[#14265A] disabled:opacity-70 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {isUploading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                        <path className="opacity-85" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                      </svg>
                      <span>Menjana &amp; Memuat Naik...</span>
                    </>
                  ) : (
                    <span>{uploadResult ? 'Muat Naik Semula' : 'Muat Naik ke Google Drive'}</span>
                  )}
                </button>
              </div>
            </>
          ) : (
            /* Settings / Setup View */
            <form onSubmit={handleSaveSettings} className="space-y-4">
              {!hasValidUrl && (
                <div className="rounded-xl border border-[#D6D1C7] bg-[#FAF9F7] p-3.5 text-xs text-[#44403C] leading-relaxed">
                  Sambungkan URL Google Apps Script folder sekolah sekali sahaja. Selepas disimpan, guru boleh terus memuat naik PDF tanpa perlu log masuk akaun Google.
                </div>
              )}

              <div>
                <label htmlFor="drive-script-url" className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  URL Web App Google Apps Script
                </label>
                <input
                  id="drive-script-url"
                  type="url"
                  required
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="lp-input"
                  value={draftScriptUrl}
                  onChange={e => {
                    setDraftScriptUrl(e.target.value);
                    if (formError) setFormError(null);
                  }}
                />
              </div>

              <div>
                <label htmlFor="drive-folder-id" className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  ID Folder Google Drive (Pilihan)
                </label>
                <input
                  id="drive-folder-id"
                  type="text"
                  placeholder="Biarkan kosong jika sudah ditetapkan dalam Code.gs"
                  className="lp-input"
                  value={draftFolderId}
                  onChange={e => setDraftFolderId(e.target.value)}
                />
              </div>

              <label
                htmlFor="drive-organize-sektor"
                className="flex items-start gap-2.5 text-xs text-[#1C1917] select-none py-1"
              >
                <input
                  id="drive-organize-sektor"
                  type="checkbox"
                  checked={draftOrganize}
                  onChange={e => setDraftOrganize(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#857F76] accent-[#1E3A8A]"
                />
                <span>
                  <span className="font-semibold block">Susun automatik ikut Tahun &amp; Sektor</span>
                  <span className="text-[#57534E]">
                    Cipta subfolder seperti OPR {tahun || '2027'} / {sektor || 'HEM'} secara automatik.
                  </span>
                </span>
              </label>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                  {formError}
                </p>
              )}

              {/* Collapsible Setup Guide for School Admin */}
              <details className="rounded-xl border border-[#D6D1C7] bg-[#FAF9F7]">
                <summary className="px-3.5 py-3 text-xs font-semibold text-[#1E3A8A] flex items-center justify-between">
                  <span>Panduan Pemasangan Admin (Code.gs)</span>
                  <span className="text-[11px] text-[#57534E] font-normal">Klik untuk buka</span>
                </summary>
                <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 text-xs text-[#44403C] border-t border-[#ECE8E1]">
                  <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                    <li>
                      Buka{' '}
                      <a
                        href="https://script.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1E3A8A] underline font-semibold"
                      >
                        script.google.com
                      </a>{' '}
                      dan cipta projek baharu.
                    </li>
                    <li>Tampal kod di bawah dan masukkan ID Folder Google Drive sekolah anda.</li>
                    <li>
                      Klik <strong>Deploy &gt; New deployment &gt; Web app</strong> (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>), kemudian salin URL <code className="bg-white px-1 py-0.5 rounded border border-[#D6D1C7]">/exec</code> ke ruangan di atas.
                    </li>
                  </ol>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-semibold text-[#57534E]">
                      google-apps-script/Code.gs
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="min-h-[34px] px-3 py-1 rounded-md border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-[#EFF6FF] text-xs font-semibold transition-colors"
                    >
                      {copiedCode ? 'Kod Disalin' : 'Salin Kod Code.gs'}
                    </button>
                  </div>

                  <pre className="max-h-40 overflow-auto rounded-lg bg-[#1C1917] text-[#F5F3EF] p-3 text-[11px] leading-relaxed">
                    <code>{APPS_SCRIPT_TEMPLATE}</code>
                  </pre>
                </div>
              </details>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#D6D1C7] bg-white hover:bg-[#F5F3EF] text-[#1C1917] text-sm font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold transition-colors"
                >
                  Simpan Tetapan
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriveUploadModal;
