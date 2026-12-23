
import React from 'react';
import { ReportData } from '../types';
import oprHeaderImg from '../assets/opr-header.png';

interface Props {
  data: ReportData;
}

const ReportPreview: React.FC<Props> = ({ data }) => {
  const formatList = (text: string) => {
    return text.split('\n').filter(line => line.trim() !== '').map((line, i) => (
      <div key={i} className="flex items-start gap-1.5 mb-1 leading-snug text-left">
        <span className="text-black font-bold flex-shrink-0">•</span>
        <span className="break-words w-full">{line.replace(/^[•-]\s*/, '')}</span>
      </div>
    ));
  };

  const currentYear = data.tahun || '2027';

  const tarikhParts = data.tarikhMasa
    ? data.tarikhMasa.split(' | ').map(p => p.trim()).filter(Boolean)
    : [];

  return (
    <div 
      className="bg-white relative overflow-hidden font-sans flex flex-col" 
      style={{ 
        width: '210mm', 
        height: '297mm',
        minWidth: '210mm',
        minHeight: '297mm',
        maxWidth: '210mm',
        maxHeight: '297mm',
        boxSizing: 'border-box',
        margin: '0',
        padding: '0',
        WebkitFontSmoothing: 'antialiased'
      }}
    >
      
      {/* HEADER */}
      <div className="w-full flex-none overflow-hidden leading-[0]">
        <img 
          src={oprHeaderImg} 
          alt="Kepala Surat Rasmi OPR SMA Al-Hasanah" 
          width={640}
          height={83}
          className="w-full h-auto block border-none"
          style={{ width: '100%' }}
        />
      </div>

      {/* BAR TAJUK - Displays TAJUK PROGRAM */}
      <div className="bg-black text-white py-2 px-6 text-center flex-none min-h-[42px] flex items-center justify-center overflow-hidden">
        <p className="text-[11.5px] font-bold uppercase tracking-wider leading-tight break-words max-w-full m-0">
            TAJUK PROGRAM: {data.tajukProgram || 'TAJUK PROGRAM'}
        </p>
      </div>

      {/* KANDUNGAN UTAMA */}
      <div className="flex flex-col flex-grow w-full overflow-hidden">
        
        {/* Bahagian Gambar Atas (2 Gambar) */}
        <div className="grid grid-cols-2 h-[82mm] w-full flex-none">
            <div className="border-r border-b border-white relative bg-slate-50 overflow-hidden">
                {data.images[0] ? (
                    <img src={data.images[0]} className="w-full h-full object-cover block" alt="Gambar aktiviti 1" width={397} height={310} />
                ) : (
                    <div className="flex items-center justify-center h-full text-slate-500 text-[10px] uppercase font-bold italic">Gambar 1</div>
                )}
            </div>
            <div className="border-b border-white relative bg-slate-50 overflow-hidden">
                {data.images[1] ? (
                    <img src={data.images[1]} className="w-full h-full object-cover block" alt="Gambar aktiviti 2" width={397} height={310} />
                ) : (
                    <div className="flex items-center justify-center h-full text-slate-500 text-[10px] uppercase font-bold italic">Gambar 2</div>
                )}
            </div>
        </div>

        {/* Bahagian Grid Maklumat */}
        <div className="flex flex-grow w-full overflow-hidden">
            
            {/* KOLUM KIRI: JADUAL MAKLUMAT */}
            <div className="w-[55%] flex flex-col text-[11px] border-r-2 border-white h-full bg-[#dbe9f6]">
                <div className="flex border-b border-white min-h-[38px]">
                    <div className="w-[30%] bg-[#8ca9c9] p-2.5 font-bold uppercase flex items-center shrink-0 text-[11px]">SEKTOR</div>
                    <div className="w-[70%] p-2.5 font-semibold uppercase flex items-center leading-tight break-words text-[11px]">{data.sektor || '-'}</div>
                </div>
                <div className="flex border-b border-white min-h-[38px]">
                    <div className="w-[30%] bg-[#8ca9c9] p-2.5 font-bold uppercase flex items-center shrink-0 text-[11px]">ANJURAN</div>
                    <div className="w-[70%] p-2.5 font-semibold uppercase flex items-center leading-tight break-words text-[11px]">{data.anjuran || '-'}</div>
                </div>
                <div className="flex border-b border-white min-h-[48px]">
                    <div className="w-[30%] bg-[#8ca9c9] p-2.5 font-bold uppercase flex items-center leading-tight shrink-0 text-[11px]">TARIKH /<br/>MASA</div>
                    <div className="w-[70%] p-2.5 font-semibold uppercase flex flex-col justify-center leading-snug break-words text-[11px]">
                      {tarikhParts.length > 0 ? (
                        tarikhParts.map((part, idx) => (
                          <span key={idx}>{part}</span>
                        ))
                      ) : (
                        '-'
                      )}
                    </div>
                </div>
                <div className="flex border-b border-white min-h-[38px]">
                    <div className="w-[30%] bg-[#8ca9c9] p-2.5 font-bold uppercase flex items-center shrink-0 text-[11px]">TEMPAT</div>
                    <div className="w-[70%] p-2.5 font-semibold uppercase flex items-center leading-tight break-words text-[11px]">{data.tempat || '-'}</div>
                </div>
                
                {/* Kandungan Fleksibel */}
                <div className="flex border-b border-white flex-[1.4] min-h-0 overflow-hidden">
                    <div className="w-[30%] bg-[#f1f5f9] p-2.5 font-bold uppercase flex items-center border-r border-slate-200 shrink-0 text-[11px]">PENGLIBATAN</div>
                    <div className="w-[70%] bg-[#e2e8f0] p-2.5 font-medium uppercase text-[10px] overflow-hidden leading-snug">
                        {data.penglibatan ? formatList(data.penglibatan) : '-'}
                    </div>
                </div>
                <div className="flex border-b border-white flex-[2.2] min-h-0 overflow-hidden">
                    <div className="w-[30%] bg-[#dbe9f6] p-2.5 font-bold uppercase flex items-center border-r border-white shrink-0 text-[11px]">OBJEKTIF</div>
                    <div className="w-[70%] p-2.5 font-medium text-[10px] leading-snug overflow-hidden">
                         {data.objektif ? formatList(data.objektif) : '-'}
                    </div>
                </div>
                <div className="flex flex-grow min-h-0 overflow-hidden">
                    <div className="w-[30%] bg-[#f1f5f9] p-2.5 font-bold uppercase flex items-center border-r border-slate-200 shrink-0 text-[11px]">RUMUSAN</div>
                    <div className="w-[70%] bg-[#e2e8f0] p-2.5 font-medium text-[10px] flex items-center leading-snug break-words overflow-hidden">
                         {data.rumusan ? <div className="flex items-start gap-1.5"><span className="text-black font-bold flex-shrink-0">•</span><span>{data.rumusan}</span></div> : '-'}
                    </div>
                </div>
            </div>

            {/* KOLUM KANAN: GAMBAR 3 & INFO PENYEDIA */}
            <div className="w-[45%] flex flex-col bg-white h-full">
                <div className="h-[52%] bg-slate-50 relative overflow-hidden border-b border-white flex-none">
                     {data.images[2] ? (
                        <img src={data.images[2]} className="w-full h-full object-cover block" alt="Gambar aktiviti 3" width={357} height={310} />
                    ) : (
                        <div className="flex items-center justify-center h-full text-slate-500 text-[10px] uppercase font-bold italic">Gambar 3</div>
                    )}
                </div>
                
                <div className="flex-grow flex flex-col items-center justify-center p-5 text-center bg-[#fcfdfe]">
                    <p className="text-[#1e3a8a] text-base font-bold uppercase leading-none tracking-tight m-0">
                        ONE PAGE REPORT (OPR)
                    </p>
                    <span className="text-[44px] font-black leading-none text-[#0033cc] block mt-1 tracking-tighter">{currentYear}</span>
                    
                    <div className="mt-4 w-full">
                        <p className="text-[#1e3a8a] font-bold uppercase text-[9px] mb-1 tracking-wider opacity-90">LAPORAN DISEDIAKAN OLEH:</p>
                        <div className="h-[1.5px] w-14 bg-[#1e3a8a] mx-auto mb-1.5 opacity-25"></div>
                        <p className="text-black text-[11.5px] uppercase font-bold leading-tight break-words px-3">
                            {data.disediakanOleh || 'NAMA PENYEDIA'}
                        </p>
                        {data.jawatan ? (
                          <p className="text-slate-600 text-[10px] uppercase font-semibold leading-tight break-words px-3 mt-1">
                            {data.jawatan}
                          </p>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="w-full flex-none overflow-hidden leading-[0] mt-auto">
        <a href="https://ibb.co/Hfbd9V1c" target="_blank" rel="noopener noreferrer" className="block w-full">
          <img 
            src="https://i.ibb.co/8LfcQ0Ty/Copy-of-OPR-SAINS-DAN-MATEMATIK-1.png" 
            alt="Kaki Surat Rasmi OPR SMA Al-Hasanah" 
            width={794}
            height={68}
            className="w-full h-auto block border-none"
            style={{ width: '100%', margin: '0', padding: '0', display: 'block' }}
            crossOrigin="anonymous"
          />
        </a>
      </div>

    </div>
  );
};

export default ReportPreview;
