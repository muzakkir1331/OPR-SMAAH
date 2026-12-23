import React, { useState, useEffect } from 'react';
import { ReportData } from '../types';

export const SENARAI_GURU: string[] = [
  "Zulkifli bin Ab Kadir",
  "Abu Pzize bin Hassim",
  "Aisyah binti Che Ismail",
  "Norkhamisa binti Musa@Ahmad",
  "Aida Azura binti Ali",
  "Ahmad Shahi bin Mohamad Shah",
  "Siti Salwa binti Abu Bakar",
  "Muhammad Izzat bin Mohd Nawi",
  "Azizah binti Jaafar",
  "Nur Ain binti Ab. Hamid",
  "Zulkhairil bin Zakaria",
  "Nurul Iza Idani binti Ismail",
  "Siti Jaslina binti Jaafar",
  "Amirah Hakimah binti Abdul Rahman",
  "Nurulsuhaida binti Ramli",
  "Siti Hajar binti Abdul Rahim",
  "Ain Atifah binti Hamdan",
  "Faizlan bin Ibrahim",
  "Mohd Azizol bin Mohd Ghazali",
  "Mohamad Shahir Ashraf bin Abdul Razak",
  "Muhammad Alif bin Muhamed",
  "Siti Zakirah binti Mohd Salleh",
  "Mariatun Qibtiah binti Khalil Safri",
  "Fatanah binti Md Jazi",
  "Siti Anis Najihah binti Mohd Shaiful Bahri",
  "Siti Maysarah binti Borhan",
  "Muhammad Muzakkir bin Mohd Mohtar",
  "Sakinah binti Mamat"
];

export const SENARAI_JAWATAN: string[] = [
  "Guru Penolong / Guru Akademik",
  "Penyelaras Program",
  "Setiausaha Program",
  "Ketua Panitia",
  "Guru Kanan Mata Pelajaran (GKMP)",
  "Guru Penolong Kanan Pentadbiran",
  "Guru Penolong Kanan HEM",
  "Guru Penolong Kanan Kokurikulum",
  "Guru Penolong Kanan Petang",
  "Guru Bimbingan & Kaunseling",
  "Guru Perpustakaan & Media",
  "Guru Disiplin",
  "Setiausaha Panitia"
];

const IMAGE_SLOTS = [
  { index: 0, title: 'Gambar 1', hint: 'Atas kiri' },
  { index: 1, title: 'Gambar 2', hint: 'Atas kanan' },
  { index: 2, title: 'Gambar 3', hint: 'Bawah kanan' },
];

export const PILIHAN_MASA: string[] = [
  '7:00 AM',
  '7:30 AM',
  '8:00 AM',
  '8:30 AM',
  '9:00 AM',
  '9:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
  '9:30 PM',
  '10:00 PM',
];

interface Props {
  data: ReportData;
  onUpdate: (data: Partial<ReportData>) => void;
  onEnhance: (field: 'objektif' | 'rumusan') => void;
  enhancingField: 'objektif' | 'rumusan' | null;
  onGenerateAll: () => void;
  isGeneratingAll: boolean;
  onReset: () => void;
  onLoadSample: () => void;
  isEmpty: boolean;
}

const ReportForm: React.FC<Props> = ({
  data,
  onUpdate,
  onEnhance,
  enhancingField,
  onGenerateAll,
  isGeneratingAll,
  onReset,
  onLoadSample,
  isEmpty,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const [rawDate = '', rawTime = ''] = data.tarikhMasa.split(' | ');
  const [rawStartTime = '', rawEndTime = ''] = rawTime.includes(' - ')
    ? rawTime.split(' - ').map(t => t.trim())
    : [rawTime.trim(), ''];

  const formatTimeRange = (start: string, end: string) => {
    if (start && end) return `${start} - ${end}`;
    return start || end || '';
  };

  useEffect(() => {
    if (!confirmClear) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmClear(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClear]);

  const updateDateTime = (newDate: string, newStart: string, newEnd: string) => {
    const combinedTime = formatTimeRange(newStart, newEnd);
    if (!newDate && !combinedTime) {
      onUpdate({ tarikhMasa: '' });
      return;
    }
    onUpdate({ tarikhMasa: `${newDate} | ${combinedTime}` });
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Gagal membaca fail gambar'));
      reader.readAsDataURL(file);
    });

  const handleSlotFileChange = async (
    slotIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []) as File[];
    e.target.value = '';
    if (files.length === 0) return;

    try {
      const urls = await Promise.all(files.map(readFileAsDataUrl));
      const nextImages = [...data.images];
      while (nextImages.length < 3) nextImages.push('');

      if (urls.length === 1) {
        nextImages[slotIndex] = urls[0];
      } else {
        let cursor = slotIndex;
        for (const url of urls) {
          if (cursor >= 3) break;
          nextImages[cursor] = url;
          cursor += 1;
        }
      }

      // Trim trailing empty slots while preserving explicit slot indices
      while (nextImages.length > 0 && !nextImages[nextImages.length - 1]) {
        nextImages.pop();
      }
      onUpdate({ images: nextImages });
    } catch {
      // Ignore unreadable file errors silently; user can retry
    }
  };

  const removeImageAt = (slotIndex: number) => {
    const nextImages = [...data.images];
    if (slotIndex < nextImages.length) {
      nextImages[slotIndex] = '';
      while (nextImages.length > 0 && !nextImages[nextImages.length - 1]) {
        nextImages.pop();
      }
      onUpdate({ images: nextImages });
    }
  };

  const filledFieldsCount = [
    data.tajukProgram,
    data.sektor,
    data.anjuran,
    rawDate,
    rawTime,
    data.tempat,
    data.penglibatan,
    data.objektif,
    data.rumusan,
    data.disediakanOleh,
  ].filter(v => v && v.trim().length > 0).length;

  const uploadedPhotosCount = data.images.filter(Boolean).length;
  const completionPct = Math.round((filledFieldsCount / 10) * 100);

  const labelClass = 'block text-xs font-semibold text-[#44403C] mb-1.5';
  const sectionCardClass =
    'bg-white rounded-xl border border-[#D6D1C7] p-4 sm:p-5 space-y-4';

  return (
    <div className="space-y-4">
      {/* Completeness & Quick Actions Bar */}
      <div className="bg-white rounded-xl border border-[#D6D1C7] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#57534E]">
              Status Kelengkapan Borang
            </p>
            <p className="text-sm font-bold text-[#1C1917] tabular-nums mt-0.5">
              {filledFieldsCount}/10 medan diisi &middot; {uploadedPhotosCount}/3 gambar
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isEmpty ? (
              <button
                type="button"
                onClick={onLoadSample}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-[#EFF6FF] active:bg-[#DBEAFE] text-xs font-semibold transition-colors"
              >
                Muat Contoh
              </button>
            ) : confirmClear ? (
              <div
                className="flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2.5 py-1"
                role="group"
                aria-label="Sahkan kosongkan borang"
              >
                <span className="text-xs font-semibold text-[#991B1B]">
                  Kosongkan?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    setConfirmClear(false);
                  }}
                  className="min-h-[36px] px-2.5 rounded-md bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold transition-colors"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] px-2.5 rounded-md bg-white border border-[#D6D1C7] text-[#1C1917] hover:bg-[#F5F3EF] text-xs font-semibold transition-colors"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg border border-[#D6D1C7] text-[#57534E] hover:text-[#B91C1C] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] active:bg-[#FEE2E2] text-xs font-semibold transition-colors"
              >
                Kosongkan Borang
              </button>
            )}
          </div>
        </div>

        <div
          className="h-1.5 w-full bg-[#ECE8E1] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Peratus kelengkapan borang"
        >
          <div
            className="h-full bg-[#1E3A8A] rounded-full transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Section 01: Maklumat Asas */}
      <section className={sectionCardClass} aria-labelledby="sec-maklumat-asas">
        <div className="flex items-baseline gap-2.5 pb-2.5 border-b border-[#ECE8E1]">
          <span className="text-xs font-bold text-[#1E3A8A] tabular-nums">01</span>
          <h2 id="sec-maklumat-asas" className="font-editorial text-base font-bold text-[#1C1917]">
            Maklumat Asas Program
          </h2>
        </div>

        <div>
          <label htmlFor="field-tajuk" className={labelClass}>
            Tajuk Program
          </label>
          <textarea
            id="field-tajuk"
            rows={2}
            placeholder="Masukkan tajuk rasmi program"
            className="lp-input resize-y"
            value={data.tajukProgram}
            onChange={e => onUpdate({ tajukProgram: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="field-sektor" className={labelClass}>
              Sektor
            </label>
            <select
              id="field-sektor"
              className="lp-input"
              value={data.sektor}
              onChange={e => onUpdate({ sektor: e.target.value })}
            >
              <option value="PENTADBIRAN">PENTADBIRAN</option>
              <option value="KURIKULUM">KURIKULUM</option>
              <option value="KOKURIKULUM">KOKURIKULUM</option>
              <option value="HAL EHWAL MURID (HEM)">HAL EHWAL MURID (HEM)</option>
            </select>
          </div>

          <div>
            <label htmlFor="field-anjuran" className={labelClass}>
              Anjuran
            </label>
            <input
              id="field-anjuran"
              type="text"
              placeholder="Contoh: Unit Sains dan Matematik"
              className="lp-input"
              value={data.anjuran}
              onChange={e => onUpdate({ anjuran: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label htmlFor="field-tarikh" className={labelClass}>
            Tarikh
          </label>
          <input
            id="field-tarikh"
            type="date"
            className="lp-input tabular-nums"
            value={rawDate}
            onChange={e => updateDateTime(e.target.value, rawStartTime, rawEndTime)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="field-masa-mula" className={labelClass}>
              Waktu Mula
            </label>
            <select
              id="field-masa-mula"
              className="lp-input tabular-nums"
              value={rawStartTime}
              onChange={e => updateDateTime(rawDate, e.target.value, rawEndTime)}
            >
              <option value="">Pilih waktu mula</option>
              {rawStartTime && !PILIHAN_MASA.includes(rawStartTime) && (
                <option value={rawStartTime}>{rawStartTime}</option>
              )}
              {PILIHAN_MASA.map(slot => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="field-masa-tamat" className={labelClass}>
              Waktu Tamat
            </label>
            <select
              id="field-masa-tamat"
              className="lp-input tabular-nums"
              value={rawEndTime}
              onChange={e => updateDateTime(rawDate, rawStartTime, e.target.value)}
            >
              <option value="">Pilih waktu tamat</option>
              {rawEndTime && !PILIHAN_MASA.includes(rawEndTime) && (
                <option value={rawEndTime}>{rawEndTime}</option>
              )}
              {PILIHAN_MASA.map(slot => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="field-tempat" className={labelClass}>
              Tempat
            </label>
            <input
              id="field-tempat"
              type="text"
              placeholder="Contoh: Dewan Terbuka SMA Al-Hasanah"
              className="lp-input"
              value={data.tempat}
              onChange={e => onUpdate({ tempat: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="field-tahun" className={labelClass}>
              Tahun
            </label>
            <input
              id="field-tahun"
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="2027"
              className="lp-input tabular-nums"
              value={data.tahun}
              onChange={e => onUpdate({ tahun: e.target.value })}
            />
          </div>
        </div>
      </section>

      {/* Section 02: Kandungan Laporan */}
      <section className={sectionCardClass} aria-labelledby="sec-kandungan">
        <div className="flex items-baseline gap-2.5 pb-2.5 border-b border-[#ECE8E1]">
          <span className="text-xs font-bold text-[#1E3A8A] tabular-nums">02</span>
          <h2 id="sec-kandungan" className="font-editorial text-base font-bold text-[#1C1917]">
            Kandungan Laporan
          </h2>
        </div>

        <div>
          <label htmlFor="field-penglibatan" className={labelClass}>
            Penglibatan
          </label>
          <textarea
            id="field-penglibatan"
            rows={3}
            placeholder="Tulis satu kumpulan atau nama setiap baris"
            className="lp-input resize-y"
            value={data.penglibatan}
            onChange={e => onUpdate({ penglibatan: e.target.value })}
          />
          <p className="text-xs text-[#57534E] mt-1">
            Setiap baris baharu akan dipaparkan sebagai senarai titik pada laporan.
          </p>
        </div>

        {/* Gemini Auto-Generate Objektif & Rumusan */}
        <div className="rounded-xl border border-[#047857]/25 bg-[#ECFDF5] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#065F46]">
              Jana Objektif &amp; Rumusan Automatik (Gemini)
            </p>
            <p className="text-xs text-[#065F46] mt-0.5 leading-snug">
              {data.tajukProgram.trim()
                ? 'Menjana 3 hingga 4 objektif SMART dan rumusan rasmi berdasarkan maklumat program.'
                : 'Isi Tajuk Program di Bahagian 01 terlebih dahulu untuk menjana secara automatik.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGenerateAll}
            disabled={isGeneratingAll || enhancingField !== null || !data.tajukProgram.trim()}
            className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg bg-[#047857] hover:bg-[#065F46] active:bg-[#064E3B] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {isGeneratingAll ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-85" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                </svg>
                <span>Menjana...</span>
              </>
            ) : (
              <span>Jana Objektif &amp; Rumusan</span>
            )}
          </button>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label htmlFor="field-objektif" className="text-xs font-semibold text-[#44403C]">
              Objektif Program
            </label>
            <button
              type="button"
              onClick={() => onEnhance('objektif')}
              disabled={isGeneratingAll || enhancingField !== null || !data.objektif.trim()}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#047857]/30 text-[#065F46] hover:bg-[#D1FAE5] active:bg-[#A7F3D0] disabled:opacity-50 disabled:hover:bg-[#ECFDF5] text-xs font-semibold transition-colors"
            >
              {enhancingField === 'objektif' ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                  </svg>
                  <span>Memurnikan...</span>
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
                  </svg>
                  <span>Murnikan Teks</span>
                </>
              )}
            </button>
          </div>
          <textarea
            id="field-objektif"
            rows={3}
            placeholder="Masukkan objektif program (satu objektif setiap baris)"
            className="lp-input resize-y"
            value={data.objektif}
            onChange={e => onUpdate({ objektif: e.target.value })}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label htmlFor="field-rumusan" className="text-xs font-semibold text-[#44403C]">
              Rumusan Program
            </label>
            <button
              type="button"
              onClick={() => onEnhance('rumusan')}
              disabled={isGeneratingAll || enhancingField !== null || !data.rumusan.trim()}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#047857]/30 text-[#065F46] hover:bg-[#D1FAE5] active:bg-[#A7F3D0] disabled:opacity-50 disabled:hover:bg-[#ECFDF5] text-xs font-semibold transition-colors"
            >
              {enhancingField === 'rumusan' ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                  </svg>
                  <span>Memurnikan...</span>
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
                  </svg>
                  <span>Murnikan Teks</span>
                </>
              )}
            </button>
          </div>
          <textarea
            id="field-rumusan"
            rows={3}
            placeholder="Masukkan rumusan ringkas pelaksanaan program"
            className="lp-input resize-y"
            value={data.rumusan}
            onChange={e => onUpdate({ rumusan: e.target.value })}
          />
        </div>
      </section>

      {/* Section 03: Gambar Program */}
      <section className={sectionCardClass} aria-labelledby="sec-gambar">
        <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#ECE8E1]">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-bold text-[#1E3A8A] tabular-nums">03</span>
            <h2 id="sec-gambar" className="font-editorial text-base font-bold text-[#1C1917]">
              Gambar Program
            </h2>
          </div>
          <span className="text-xs font-medium text-[#57534E] tabular-nums">
            {uploadedPhotosCount} / 3 dimuat naik
          </span>
        </div>

        <p className="text-xs text-[#57534E]">
          Pilih sehingga 3 keping gambar. Setiap petak sepadan dengan kedudukan gambar pada halaman A4.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {IMAGE_SLOTS.map(slot => {
            const imgSrc = data.images[slot.index];
            const inputId = `field-image-slot-${slot.index}`;
            return (
              <div key={slot.index} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1C1917]">
                    {slot.title}
                  </span>
                  <span className="text-[11px] text-[#57534E]">{slot.hint}</span>
                </div>

                {imgSrc ? (
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#D6D1C7] bg-[#F5F3EF]">
                    <img
                      src={imgSrc}
                      alt={`${slot.title} (${slot.hint})`}
                      width={320}
                      height={240}
                      className="w-full h-full object-cover block"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-[#1C1917]/80 px-2 py-1.5 flex items-center justify-between gap-1">
                      <label
                        htmlFor={inputId}
                        className="text-[11px] font-semibold text-white hover:underline px-1.5 py-1 rounded"
                      >
                        Tukar
                        <input
                          id={inputId}
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={e => handleSlotFileChange(slot.index, e)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => removeImageAt(slot.index)}
                        aria-label={`Buang ${slot.title}`}
                        className="text-[11px] font-semibold text-[#FECACA] hover:text-white px-1.5 py-1 rounded"
                      >
                        Buang
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor={inputId}
                    className="aspect-[4/3] min-h-[96px] rounded-lg border border-dashed border-[#857F76] bg-[#FAF9F7] hover:bg-[#F1EEE8] hover:border-[#1E3A8A] transition-colors flex flex-col items-center justify-center gap-1 text-center p-2"
                  >
                    <svg
                      className="w-5 h-5 text-[#57534E]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
                    </svg>
                    <span className="text-xs font-semibold text-[#44403C]">
                      Muat Naik
                    </span>
                    <input
                      id={inputId}
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={e => handleSlotFileChange(slot.index, e)}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 04: Penyedia Laporan */}
      <section className={sectionCardClass} aria-labelledby="sec-penyedia">
        <div className="flex items-baseline gap-2.5 pb-2.5 border-b border-[#ECE8E1]">
          <span className="text-xs font-bold text-[#1E3A8A] tabular-nums">04</span>
          <h2 id="sec-penyedia" className="font-editorial text-base font-bold text-[#1C1917]">
            Penyedia Laporan
          </h2>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="field-guru-select" className={labelClass}>
              Pilih Nama Guru (Senarai SMA Al-Hasanah)
            </label>
            <select
              id="field-guru-select"
              className="lp-input"
              value={
                SENARAI_GURU.find(
                  g =>
                    g.toLowerCase() === data.disediakanOleh.trim().toLowerCase() ||
                    data.disediakanOleh.trim().toLowerCase().includes(g.toLowerCase())
                ) || ''
              }
              onChange={e => {
                if (e.target.value) {
                  onUpdate({ disediakanOleh: e.target.value });
                }
              }}
            >
              <option value="">Pilih nama guru daripada senarai</option>
              {SENARAI_GURU.map((nama, idx) => (
                <option key={idx} value={nama}>
                  {nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="field-disediakan-oleh" className={labelClass}>
              Nama Penuh pada Laporan
            </label>
            <input
              id="field-disediakan-oleh"
              type="text"
              placeholder="Taip nama penuh jika tiada dalam senarai"
              className="lp-input"
              value={data.disediakanOleh}
              onChange={e => onUpdate({ disediakanOleh: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <div>
            <label htmlFor="field-jawatan-select" className={labelClass}>
              Pilih Templat Jawatan
            </label>
            <select
              id="field-jawatan-select"
              className="lp-input"
              value={
                SENARAI_JAWATAN.find(
                  j => j.toLowerCase() === (data.jawatan || '').trim().toLowerCase()
                ) || ''
              }
              onChange={e => {
                if (e.target.value) {
                  onUpdate({ jawatan: e.target.value });
                }
              }}
            >
              <option value="">Pilih jawatan atau templat</option>
              {SENARAI_JAWATAN.map((jwt, idx) => (
                <option key={idx} value={jwt}>
                  {jwt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="field-jawatan" className={labelClass}>
              Jawatan pada Laporan
            </label>
            <input
              id="field-jawatan"
              type="text"
              placeholder="Contoh: Guru Akademik / Setiausaha Program"
              className="lp-input"
              value={data.jawatan || ''}
              onChange={e => onUpdate({ jawatan: e.target.value })}
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default ReportForm;
