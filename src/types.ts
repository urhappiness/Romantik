export type Status = 'Masuk' | 'Diproses' | 'Selesai';
export type SubStatus = 'pemeriksaan' | 'perbaikan' | 'pengesahan' | 'penerbitan' | 'layak' | 'ditolak' | 'dibatalkan';

export interface Activity {
  id: string;
  judul: string;
  penyelenggara: string;
  tahun: number;
  tglPengajuan: string;
  didelegasikanKe: string;
  status: Status;
  subStatus?: SubStatus;
  tglPerbaikanTerakhir?: string;
  tglSelesai?: string;
  prosesPemeriksaan?: string;
  suratKomitmen?: string;
}

export interface Identification {
  id: string;
  klPemda: string;
  indikatorTujuanRpjmd: string;
  romantik2025: string;
  judulKegiatan2025: string;
  periodeKegiatan: string;
  waktuKegiatanTerakhir: string;
  unitKerjaProdusenData: string;
  caraPengumpulanData: number; // 1-4
  dataIndikatorUtama: string;
  apakahDataPrioritas: number; // 1-2
  pemanfaatanData: number; // 1-3
  ket: number; // 1-3
}

export interface SummaryCard {
  label: string;
  count: number;
  color: string;
  icon: string;
  subStatus?: SubStatus;
}
