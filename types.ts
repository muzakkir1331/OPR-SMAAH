
export interface ReportData {
  tajukProgram: string;
  sektor: string;
  anjuran: string;
  tarikhMasa: string;
  tempat: string;
  penglibatan: string;
  objektif: string;
  rumusan: string;
  images: string[];
  disediakanOleh: string;
  jawatan: string;
  tahun: string;
}

export interface HeaderProps {
  onExportPDF: () => void;
  onShareDrive: () => void;
}
