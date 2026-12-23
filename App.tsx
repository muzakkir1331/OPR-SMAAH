import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ReportData } from './types';
import ReportForm from './components/ReportForm';
import ReportPreview from './components/ReportPreview';
import DriveUploadModal from './components/DriveUploadModal';
import { enhanceContent, generateProgramContent } from './geminiService';
import {
  DriveConfig,
  DriveUploadResult,
  loadDriveConfig,
  uploadPdfToDrive,
} from './driveService';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const DEFAULT_REPORT_YEAR = '2027';
const DRAFT_STORAGE_KEY = 'laporpantas_draft_v2';

const SAMPLE_REPORT: ReportData = {
  tajukProgram: 'MINGGU MURID CERIA GURU BAHAGIA, SEKOLAH BITARA NEGARA SEJAHTERA',
  sektor: 'HAL EHWAL MURID (HEM)',
  anjuran: 'UNIT SAINS DAN MATEMATIK',
  tarikhMasa: '2027-01-12 | 8:00 AM - 12:30 PM',
  tempat: 'DEWAN TERBUKA SMA AL-HASANAH',
  penglibatan: 'SEMUA PELAJAR TINGKATAN 1-4\nEN MUHAMMAD IZZAT BIN MOHD NAWI\nPN SITI HAJAR BINTI ABDUL RAHIM',
  objektif: 'Mewujudkan suasana pembelajaran yang menyeronokkan.\nMenggalakkan pemikiran kritis dan logik.',
  rumusan: 'Program berjalan dengan lancar.',
  images: [],
  disediakanOleh: 'PN AMIRAH HAKIMAH BINTI ABDUL RAHMAN',
  jawatan: 'GURU AKADEMIK / SETIAUSAHA PROGRAM',
  tahun: DEFAULT_REPORT_YEAR,
};

const EMPTY_REPORT: ReportData = {
  tajukProgram: '',
  sektor: 'HAL EHWAL MURID (HEM)',
  anjuran: '',
  tarikhMasa: '',
  tempat: '',
  penglibatan: '',
  objektif: '',
  rumusan: '',
  images: [],
  disediakanOleh: '',
  jawatan: '',
  tahun: DEFAULT_REPORT_YEAR,
};

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

function loadInitialReport(): ReportData {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return SAMPLE_REPORT;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...EMPTY_REPORT,
        ...parsed,
        images: Array.isArray(parsed.images) ? parsed.images : [],
      };
    }
  } catch {
    // Fallback to sample report when localStorage is unavailable
  }
  return SAMPLE_REPORT;
}

const App: React.FC = () => {
  const [data, setData] = useState<ReportData>(loadInitialReport);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
  const [enhancingField, setEnhancingField] = useState<'objektif' | 'rumusan' | null>(null);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [driveConfig, setDriveConfig] = useState<DriveConfig>(loadDriveConfig);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);
  const [driveUploadError, setDriveUploadError] = useState<string | null>(null);
  const [driveUploadResult, setDriveUploadResult] = useState<DriveUploadResult | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  // Responsive A4 preview scaling
  const stageRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [fitScale, setFitScale] = useState(0.72);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Dismiss toast on Escape
  useEffect(() => {
    if (!toast) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToast(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [toast]);

  // Measure preview stage width so A4 fits cleanly with zero dead vertical space
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth - 24;
      if (availableWidth > 0) {
        const nextScale = Math.min(1, Math.max(0.28, availableWidth / A4_WIDTH_PX));
        setFitScale(nextScale);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab]);

  // Auto-save text fields to localStorage
  useEffect(() => {
    try {
      const { images: _ignored, ...textOnly } = data;
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(textOnly));
      const now = new Date();
      setDraftSavedAt(
        now.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const handleUpdate = (newData: Partial<ReportData>) => {
    setData(prev => ({ ...prev, ...newData }));
  };

  const handleReset = () => {
    setData(EMPTY_REPORT);
    showToast('Borang telah dikosongkan.', 'success');
  };

  const handleLoadSample = () => {
    setData(SAMPLE_REPORT);
    showToast('Contoh laporan telah dimuatkan.', 'success');
  };

  const isFormEmpty =
    !data.tajukProgram.trim() &&
    !data.anjuran.trim() &&
    !data.tempat.trim() &&
    !data.penglibatan.trim() &&
    !data.objektif.trim() &&
    !data.rumusan.trim() &&
    !data.disediakanOleh.trim() &&
    data.images.filter(Boolean).length === 0;

  const handleEnhance = async (field: 'objektif' | 'rumusan') => {
    if (!data[field].trim()) return;
    setEnhancingField(field);
    try {
      const enhanced = await enhanceContent(field, data[field]);
      handleUpdate({ [field]: enhanced });
      showToast(
        `${field === 'objektif' ? 'Objektif' : 'Rumusan'} berjaya dimurnikan.`,
        'success'
      );
    } catch {
      showToast('Gagal memurnikan teks. Sila cuba sebentar lagi.', 'error');
    } finally {
      setEnhancingField(null);
    }
  };

  const handleGenerateProgramContent = async () => {
    if (!data.tajukProgram.trim() || isGeneratingAll || enhancingField !== null) return;
    setIsGeneratingAll(true);
    try {
      const generated = await generateProgramContent({
        tajukProgram: data.tajukProgram,
        sektor: data.sektor,
        anjuran: data.anjuran,
        tarikhMasa: data.tarikhMasa,
        tempat: data.tempat,
        penglibatan: data.penglibatan,
      });
      handleUpdate({
        objektif: generated.objektif,
        rumusan: generated.rumusan,
      });
      showToast(
        generated.source === 'gemini'
          ? 'Objektif dan rumusan berjaya dijana menggunakan Gemini.'
          : 'Objektif dan rumusan dijana dengan templat tempatan (kunci GEMINI_API_KEY belum ditetapkan dalam .env.local).',
        'success'
      );
    } catch {
      showToast('Gagal menjana objektif dan rumusan. Sila cuba lagi.', 'error');
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const buildPdfFileName = useCallback(
    (includeTimestamp = false) => {
      const safeSlug = (data.tajukProgram || 'Laporan_OPR')
        .substring(0, 28)
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'Laporan_OPR';
      return includeTimestamp ? `OPR_${safeSlug}_${Date.now()}.pdf` : `OPR_${safeSlug}.pdf`;
    },
    [data.tajukProgram]
  );

  const generateReportPdf = useCallback(async () => {
    const originalTab = activeTab;
    setActiveTab('preview');

    await new Promise(resolve => window.setTimeout(resolve, 350));

    try {
      if (!reportRef.current) {
        throw new Error('Pratinjau laporan tidak ditemui.');
      }

      const canvas = await html2canvas(reportRef.current, {
        scale: 3,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: A4_WIDTH_PX,
        windowHeight: A4_HEIGHT_PX,
        onclone: clonedDoc => {
          const reportEl = clonedDoc.querySelector('[data-report-container]');
          if (reportEl) {
            (reportEl as HTMLElement).style.transform = 'none';
          }
        },
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
      const dataUri = pdf.output('datauristring');
      const base64 = dataUri.split(',')[1] || '';

      return {
        pdf,
        base64,
        fileName: buildPdfFileName(true),
      };
    } finally {
      setActiveTab(originalTab);
    }
  }, [activeTab, buildPdfFileName]);

  const exportToPDF = async () => {
    if (isExporting || isUploadingDrive) return;
    setIsExporting(true);
    try {
      const { pdf, fileName } = await generateReportPdf();
      pdf.save(fileName);
      showToast('Fail PDF (A4) berjaya dimuat turun.', 'success');
    } catch (error) {
      console.error('Export failed', error);
      showToast(
        'Gagal menjana PDF. Pastikan sambungan internet stabil dan cuba lagi.',
        'error'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenDriveModal = () => {
    setDriveUploadError(null);
    setDriveUploadResult(null);
    setIsDriveModalOpen(true);
  };

  const handleUploadToDrive = async () => {
    if (isUploadingDrive || isExporting) return;
    setIsUploadingDrive(true);
    setDriveUploadError(null);
    setDriveUploadResult(null);

    try {
      const { base64, fileName } = await generateReportPdf();
      const result = await uploadPdfToDrive({
        pdfBase64: base64,
        fileName,
        sektor: data.sektor,
        tahun: data.tahun || DEFAULT_REPORT_YEAR,
        config: driveConfig,
      });
      setDriveUploadResult(result);
      showToast('Laporan PDF berjaya dimuat naik ke Google Drive.', 'success');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal memuat naik ke Google Drive. Sila cuba lagi.';
      setDriveUploadError(message);
      showToast(message, 'error');
    } finally {
      setIsUploadingDrive(false);
    }
  };

  const activeScale = zoomMode === 'fit' ? fitScale : zoomMode;
  const scaledWidth = Math.round(A4_WIDTH_PX * activeScale);
  const scaledHeight = Math.round(A4_HEIGHT_PX * activeScale);

  const adjustZoom = (delta: number) => {
    const base = zoomMode === 'fit' ? fitScale : zoomMode;
    const next = Math.min(1.15, Math.max(0.35, Number((base + delta).toFixed(2))));
    setZoomMode(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F3EF] text-[#1C1917]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-[#1E3A8A] focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Langkau ke kandungan utama
      </a>

      {/* Toast Notification */}
      {toast && (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          className={`lp-toast-enter fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-xl border px-4 py-3 shadow-lg flex items-center justify-between gap-3 ${
            toast.tone === 'error'
              ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
              : 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
          }`}
        >
          <span className="text-xs sm:text-sm font-semibold leading-snug">
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="shrink-0 w-7 h-7 rounded-md inline-flex items-center justify-center hover:bg-black/5 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Editorial Top Header */}
      <header className="bg-white border-b border-[#D6D1C7]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h1 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight text-[#1E3A8A]">
                LaporPantas
              </h1>
              <span className="text-xs font-semibold text-[#57534E] hidden sm:inline">
                SMA Al-Hasanah
              </span>
            </div>
            <p className="text-xs text-[#57534E] mt-0.5 truncate">
              Penjana Laporan Satu Halaman (OPR) Format A4
            </p>
          </div>

          <nav aria-label="Pautan utama" className="flex items-center gap-2.5 shrink-0">
            <a
              href="https://sites.google.com/view/sma-al-hasanah/halaman-utama"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D6D1C7] bg-white text-[#1C1917] hover:border-[#1E3A8A] hover:text-[#1E3A8A] hover:bg-[#F8FAFC] active:bg-[#EFF6FF] text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Portal eHasanah</span>
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 4h5v5M16 4l-7 7M8 5H5a1 1 0 00-1 1v9a1 1 0 001 1h9a1 1 0 001-1v-3" />
              </svg>
            </a>

            <button
              type="button"
              onClick={handleOpenDriveModal}
              disabled={isExporting || isUploadingDrive}
              className="hidden lg:inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#1E3A8A] bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] disabled:opacity-60 text-[#1E3A8A] text-sm font-semibold transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 13V5m0 0L6.75 8.25M10 5l3.25 3.25" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 13.5a3 3 0 01-.5-5.95A4.5 4.5 0 0112.8 6a3.5 3.5 0 012.7 6.5" />
              </svg>
              <span>Muat Naik Drive</span>
            </button>

            <button
              type="button"
              onClick={exportToPDF}
              disabled={isExporting || isUploadingDrive}
              className="hidden lg:inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172E6E] active:bg-[#14265A] disabled:opacity-70 text-white text-sm font-semibold transition-colors"
            >
              {isExporting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-85" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                  </svg>
                  <span>Menjana PDF...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>Muat Turun PDF (A4)</span>
                </>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Mobile & Tablet Sticky Mode Switcher */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#F5F3EF]/95 backdrop-blur-sm border-b border-[#D6D1C7] px-4 py-2.5">
        <div
          role="tablist"
          aria-label="Mod paparan laporan"
          className="max-w-2xl mx-auto grid grid-cols-2 gap-1.5 bg-[#E7E3DC] p-1 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            id="tab-edit"
            aria-selected={activeTab === 'edit'}
            aria-controls="panel-edit"
            onClick={() => setActiveTab('edit')}
            className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'edit'
                ? 'bg-[#1E3A8A] text-white'
                : 'text-[#44403C] hover:text-[#1C1917] hover:bg-white/60'
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
            </svg>
            <span>Isi Borang</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-preview"
            aria-selected={activeTab === 'preview'}
            aria-controls="panel-preview"
            onClick={() => setActiveTab('preview')}
            className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
              activeTab === 'preview'
                ? 'bg-[#1E3A8A] text-white'
                : 'text-[#44403C] hover:text-[#1C1917] hover:bg-white/60'
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 3h6l4 4v10a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v4h4" />
            </svg>
            <span>Pratinjau A4</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <main
        id="main-content"
        className="flex-1 w-full max-w-[1400px] mx-auto px-3 sm:px-6 pt-5 pb-28 lg:pb-12"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          {/* Form Column */}
          <div
            id="panel-edit"
            role="tabpanel"
            aria-labelledby="tab-edit"
            className={`${
              activeTab === 'edit' ? 'block' : 'hidden'
            } lg:block lg:col-span-5 max-w-2xl lg:max-w-none mx-auto w-full`}
          >
            <ReportForm
              data={data}
              onUpdate={handleUpdate}
              onEnhance={handleEnhance}
              enhancingField={enhancingField}
              onGenerateAll={handleGenerateProgramContent}
              isGeneratingAll={isGeneratingAll}
              onReset={handleReset}
              onLoadSample={handleLoadSample}
              isEmpty={isFormEmpty}
            />
          </div>

          {/* Preview Desk Column */}
          <section
            id="panel-preview"
            role="tabpanel"
            aria-labelledby="tab-preview"
            aria-label="Pratinjau dokumen A4"
            className={`${
              activeTab === 'preview' ? 'block' : 'hidden'
            } lg:block lg:col-span-7 max-w-3xl lg:max-w-none mx-auto w-full lg:sticky lg:top-6`}
          >
            <div className="bg-[#E7E3DC] rounded-xl border border-[#D6D1C7] overflow-hidden">
              {/* Preview Desk Toolbar */}
              <div className="bg-white/90 border-b border-[#D6D1C7] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#57534E]">
                  <span className="font-semibold text-[#1C1917]">
                    Pratinjau A4
                  </span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="tabular-nums">210 x 297 mm</span>
                  {draftSavedAt && (
                    <>
                      <span aria-hidden="true" className="hidden sm:inline">&middot;</span>
                      <span className="hidden sm:inline text-[#065F46] font-medium">
                        Draf disimpan ({draftSavedAt})
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1" role="group" aria-label="Kawalan zum pratinjau">
                  <button
                    type="button"
                    onClick={() => adjustZoom(-0.1)}
                    aria-label="Kecilkan pratinjau"
                    className="min-w-[36px] min-h-[36px] px-2 rounded-md border border-[#D6D1C7] bg-white hover:bg-[#F5F3EF] text-[#1C1917] text-sm font-bold transition-colors"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomMode('fit')}
                    className={`min-h-[36px] px-2.5 rounded-md border text-xs font-semibold tabular-nums transition-colors ${
                      zoomMode === 'fit'
                        ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                        : 'border-[#D6D1C7] bg-white hover:bg-[#F5F3EF] text-[#1C1917]'
                    }`}
                  >
                    {zoomMode === 'fit' ? `Muat (${Math.round(activeScale * 100)}%)` : `${Math.round(activeScale * 100)}%`}
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustZoom(0.1)}
                    aria-label="Besarkan pratinjau"
                    className="min-w-[36px] min-h-[36px] px-2 rounded-md border border-[#D6D1C7] bg-white hover:bg-[#F5F3EF] text-[#1C1917] text-sm font-bold transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* A4 Document Sheet Stage */}
              <div
                ref={stageRef}
                className="p-3 sm:p-5 overflow-x-auto flex justify-center"
              >
                <div
                  style={{
                    width: `${scaledWidth}px`,
                    height: `${scaledHeight}px`,
                  }}
                  className="relative shrink-0 transition-[width,height] duration-200"
                >
                  <div
                    data-report-container
                    style={{
                      width: `${A4_WIDTH_PX}px`,
                      height: `${A4_HEIGHT_PX}px`,
                      transform: `scale(${activeScale})`,
                      transformOrigin: 'top left',
                    }}
                    className="bg-white shadow-[0_12px_36px_rgba(28,25,23,0.16)]"
                  >
                    <div ref={reportRef}>
                      <ReportPreview data={data} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="hidden lg:block border-t border-[#D6D1C7] bg-white mt-auto">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center justify-between text-xs text-[#57534E]">
          <span>LaporPantas &middot; Sekolah Menengah Agama Al-Hasanah</span>
          <span>Format A4 (210mm x 297mm) sedia cetak</span>
        </div>
      </footer>

      {/* Mobile & Tablet Fixed Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-[#D6D1C7] px-3 sm:px-4 pt-3 lp-safe-bottom">
        <div className="max-w-2xl mx-auto grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleOpenDriveModal}
            disabled={isExporting || isUploadingDrive}
            className="w-full min-h-[48px] px-3 border border-[#1E3A8A] bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] disabled:opacity-60 text-[#1E3A8A] font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 13V5m0 0L6.75 8.25M10 5l3.25 3.25" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 13.5a3 3 0 01-.5-5.95A4.5 4.5 0 0112.8 6a3.5 3.5 0 012.7 6.5" />
            </svg>
            <span>Muat Naik Drive</span>
          </button>

          <button
            type="button"
            onClick={exportToPDF}
            disabled={isExporting || isUploadingDrive}
            className="w-full min-h-[48px] px-3 bg-[#1E3A8A] hover:bg-[#172E6E] active:bg-[#14265A] disabled:opacity-70 text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            {isExporting ? (
              <>
                <svg className="w-4 h-4 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-85" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                </svg>
                <span>Menjana PDF...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Muat Turun PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Google Drive Upload & Settings Modal */}
      <DriveUploadModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        config={driveConfig}
        onConfigChange={setDriveConfig}
        suggestedFileName={buildPdfFileName(false)}
        sektor={data.sektor}
        tahun={data.tahun || DEFAULT_REPORT_YEAR}
        isUploading={isUploadingDrive}
        uploadError={driveUploadError}
        uploadResult={driveUploadResult}
        onStartUpload={handleUploadToDrive}
        onClearStatus={() => {
          setDriveUploadError(null);
          setDriveUploadResult(null);
        }}
      />
    </div>
  );
};

export default App;
