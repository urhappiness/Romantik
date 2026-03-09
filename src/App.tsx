import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, ChevronRight, FileText, CheckCircle2, AlertCircle, 
  FileCheck, FileEdit, Send, XCircle, Ban, ChevronLeft, 
  Trash2, Plus, X, ArrowRight, MessageCircle, LayoutDashboard,
  ClipboardList, Menu, Lock, LockOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from './supabaseClient';
import { Activity, Status, SubStatus, Identification } from './types';

// --- CONSTANTS ---

const DINAS_LIST = [
  'Semua', 'DPMPTSP', 'Diperta', 'Disperkop', 'Bakesbangpol', 'Disnaker', 'Disparpora', 
  'Satpol PP', 'Bapenda', 'Sekretariat DPRD', 'RSUD Dolopo', 'RSUD Caruban', 
  'Inspektorat', 'Dinsos', 'Disperkim', 'DisPerpus', 'Dishub', 'DPPKBPPP', 
  'Dindik', 'PMD', 'DLH', 'PU', 'Diskominfo', 'Dinkes', 'DKP', 'Dukcapil', 
  'BAPERIDA', 'BPKAD', 'DPBD', 'BKPSDM'
];

// --- COMPONENTS UTILITIES ---

const SidebarItem = ({ icon: Icon, label, isActive, isOpen, onClick }: { icon: any, label: string, isActive: boolean, isOpen: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${
      isActive 
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
        : 'text-slate-400 hover:bg-white/5 hover:text-white'
    }`}
  >
    <Icon className="w-5 h-5 flex-shrink-0" />
    {isOpen && <span className="text-sm font-medium truncate">{label}</span>}
    {isActive && isOpen && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />}
  </button>
);

const StatusBadge = ({ status }: { status: SubStatus | null | undefined }) => {
  if (!status) return null;
  
  const colors: Record<string, string> = {
    perbaikan: 'bg-amber-400 text-amber-950',
    pemeriksaan: 'bg-orange-400 text-orange-950',
    pengesahan: 'bg-blue-500 text-white',
    penerbitan: 'bg-green-600 text-white',
    layak: 'bg-emerald-500 text-white',
    ditolak: 'bg-red-500 text-white',
    dibatalkan: 'bg-slate-500 text-white',
  };

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${colors[status] || 'bg-gray-200 text-gray-700'}`}>
      {status}
    </span>
  );
};

const SummaryCard = ({ 
  label, count, color, icon: Icon, isActive, onClick 
}: { 
  label: string; count: number; color: string; icon: any; isActive: boolean; onClick: () => void;
}) => {
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative overflow-hidden rounded-lg p-4 cursor-pointer transition-all duration-200 border-2 ${isActive ? 'ring-2 ring-offset-2 ring-blue-500' : 'border-transparent'}`}
      style={{ backgroundColor: color }}
    >
      <div className="flex justify-between items-start relative z-10">
        <div>
          <h2 className="text-4xl font-bold text-white mb-1">{count}</h2>
          <p className="text-sm font-medium text-white/90">{label}</p>
        </div>
        <div className="p-2 bg-white/20 rounded-lg">
          <Icon className="w-8 h-8 text-white" />
        </div>
      </div>
      <div className="mt-4 flex items-center text-xs font-bold text-white/80 hover:text-white transition-colors">
        Lihat Detail <ChevronRight className="w-4 h-4 ml-1" />
      </div>
      <Icon className="absolute -right-4 -bottom-4 w-24 h-24 text-white/10 rotate-12" />
    </motion.div>
  );
};

const Modal = ({ isOpen, onClose, title, children, maxWidth = "max-w-2xl" }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode, maxWidth?: string }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`bg-white rounded-xl shadow-xl w-full ${maxWidth} overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

const DetailItem = ({ label, value, fullWidth = false }: { label: string, value: string, fullWidth?: boolean }) => (
  <div className={fullWidth ? 'md:col-span-2' : ''}>
    <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">{label}</label>
    <p className="text-sm text-slate-700 font-medium leading-relaxed">{value}</p>
  </div>
);

const IdentifikasiView = ({ 
  identifications, 
  searchTerm, 
  setSearchTerm, 
  entriesPerPage, 
  setEntriesPerPage, 
  handleEdit, 
  handleDelete, 
  setIsModalOpen,
  isEditMode,
  selectedDinas,
  setSelectedDinas
}: any) => {
  const filtered = identifications.filter((i: any) => {
    const matchesSearch = (i.klPemda || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
                         (i.judulKegiatan2025 || '').toLowerCase().includes((searchTerm || '').toLowerCase());
    const matchesDinas = selectedDinas === 'Semua' || i.klPemda === selectedDinas;
    return matchesSearch && matchesDinas;
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800">Identifikasi Kegiatan Statistik</h2>
          {isEditMode && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Tambah Identifikasi
            </button>
          )}
        </div>

        {/* Dinas Selection */}
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Pilih Dinas / Instansi</label>
            <div className="relative">
              <select
                value={selectedDinas}
                onChange={(e) => setSelectedDinas(e.target.value)}
                className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 py-2.5 px-4 pr-10 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer"
              >
                {DINAS_LIST.map((dinas) => (
                  <option key={dinas} value={dinas}>
                    {dinas}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                <ChevronRight className="w-4 h-4 rotate-90" />
              </div>
            </div>
          </div>
          
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cari Kegiatan</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Cari K/L/Pemda atau Judul..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            Show 
            <select 
              value={entriesPerPage}
              onChange={(e) => setEntriesPerPage(Number(e.target.value))}
              className="border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            entries
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-100 rounded-lg">
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-12">No</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">K/L/Pemda</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Indikator Tujuan RPJMD</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Romantik 2025</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Judul Kegiatan 2025</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Periode</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Waktu Terakhir</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Unit Kerja</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Pengumpulan Data</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Indikator Utama</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Prioritas</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Pemanfaatan</th>
                <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Keterangan</th>
                {isEditMode && <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length > 0 ? (
                filtered.map((ident: any, index: number) => (
                  <tr key={ident.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 text-sm text-slate-600 font-medium">{index + 1}</td>
                    <td className="p-4 text-sm text-slate-800 font-bold">{ident.klPemda}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.indikatorTujuanRpjmd}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.romantik2025}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.judulKegiatan2025}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.periodeKegiatan}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.waktuKegiatanTerakhir}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.unitKerjaProdusenData}</td>
                    <td className="p-4 text-sm text-slate-600">
                      {ident.caraPengumpulanData === 1 ? 'Sensus' : 
                       ident.caraPengumpulanData === 2 ? 'Survei' : 
                       ident.caraPengumpulanData === 3 ? 'Kompilasi' : 'Lainnya'}
                    </td>
                    <td className="p-4 text-sm text-slate-600">{ident.dataIndikatorUtama}</td>
                    <td className="p-4 text-sm text-slate-600">{ident.apakahDataPrioritas === 1 ? 'Ya' : 'Tidak'}</td>
                    <td className="p-4 text-sm text-slate-600">
                      {ident.pemanfaatanData === 1 ? 'Internal' : 
                       ident.pemanfaatanData === 2 ? 'Terbatas' : 'Terbuka'}
                    </td>
                    <td className="p-4 text-sm text-slate-600">
                      {ident.ket === 1 ? 'Dana' : 
                       ident.ket === 2 ? 'PMDA' : 'Lainnya'}
                    </td>
                    {isEditMode && (
                      <td className="p-4">
                        <div className="flex justify-center gap-2">
                          <button 
                            onClick={() => handleEdit(ident)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <FileEdit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(ident.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isEditMode ? 14 : 13} className="p-12 text-center text-slate-400 italic">
                    Tidak ada data identifikasi yang ditemukan
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const RekomendasiView = ({ 
  activities, 
  filteredActivities,
  activeTab, 
  setActiveTab, 
  searchTerm, 
  setSearchTerm, 
  entriesPerPage, 
  setEntriesPerPage, 
  isLoading, 
  fetchError, 
  stats, 
  activeSubFilter, 
  setActiveSubFilter, 
  currentPage, 
  setCurrentPage, 
  totalPages, 
  paginatedActivities, 
  handleEdit, 
  handleDelete, 
  handleProceed, 
  setViewingActivity, 
  setIsModalOpen, 
  fetchActivities,
  isEditMode
}: any) => {
  const renderCards = () => {
    if (activeTab === 'Diproses') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <SummaryCard 
            label="Semua Diproses" 
            count={stats.counts.Diproses} 
            color="#4b5563" 
            icon={FileText} 
            isActive={activeSubFilter === 'all'} 
            onClick={() => setActiveSubFilter('all')} 
          />
          <SummaryCard 
            label="Pemeriksaan" 
            count={stats.subCounts.pemeriksaan} 
            color="#0891b2" 
            icon={Search} 
            isActive={activeSubFilter === 'pemeriksaan'} 
            onClick={() => setActiveSubFilter('pemeriksaan')} 
          />
          <SummaryCard 
            label="Perbaikan" 
            count={stats.subCounts.perbaikan} 
            color="#eab308" 
            icon={FileEdit} 
            isActive={activeSubFilter === 'perbaikan'} 
            onClick={() => setActiveSubFilter('perbaikan')} 
          />
          <SummaryCard 
            label="Pengesahan" 
            count={stats.subCounts.pengesahan} 
            color="#2563eb" 
            icon={FileCheck} 
            isActive={activeSubFilter === 'pengesahan'} 
            onClick={() => setActiveSubFilter('pengesahan')} 
          />
          <SummaryCard 
            label="Penerbitan" 
            count={stats.subCounts.penerbitan} 
            color="#16a34a" 
            icon={Send} 
            isActive={activeSubFilter === 'penerbitan'} 
            onClick={() => setActiveSubFilter('penerbitan')} 
          />
        </div>
      );
    }
    if (activeTab === 'Selesai') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <SummaryCard 
            label="Semua Selesai" 
            count={stats.counts.Selesai} 
            color="#4b5563" 
            icon={FileText} 
            isActive={activeSubFilter === 'all'} 
            onClick={() => setActiveSubFilter('all')} 
          />
          <SummaryCard 
            label="Layak" 
            count={stats.subCounts.layak} 
            color="#16a34a" 
            icon={CheckCircle2} 
            isActive={activeSubFilter === 'layak'} 
            onClick={() => setActiveSubFilter('layak')} 
          />
          <SummaryCard 
            label="Ditolak" 
            count={stats.subCounts.ditolak} 
            color="#dc2626" 
            icon={XCircle} 
            isActive={activeSubFilter === 'ditolak'} 
            onClick={() => setActiveSubFilter('ditolak')} 
          />
          <SummaryCard 
            label="Dibatalkan" 
            count={stats.subCounts.dibatalkan} 
            color="#334155" 
            icon={Ban} 
            isActive={activeSubFilter === 'dibatalkan'} 
            onClick={() => setActiveSubFilter('dibatalkan')} 
          />
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['Masuk', 'Diproses', 'Selesai'] as Status[]).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setActiveSubFilter('all');
              }}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                activeTab === tab 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
              <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeTab === tab ? 'bg-white/20 text-white' : 'bg-red-500 text-white'}`}>
                {stats.counts[tab]}
              </span>
            </button>
          ))}
          
          {isEditMode && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="ml-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-md shadow-emerald-100"
            >
              <Plus className="w-4 h-4" /> Tambah Data
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderCards()}
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            Show 
            <select 
              value={entriesPerPage}
              onChange={(e) => setEntriesPerPage(Number(e.target.value))}
              className="border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            entries
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-100 rounded-lg">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400">Loading data...</div>
          ) : fetchError ? (
            <div className="p-12 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg border border-red-100 mb-4">
                <AlertCircle className="w-5 h-5" />
                <span className="font-medium">Error: {fetchError}</span>
              </div>
              <p className="text-slate-500 text-sm">
                Pastikan Anda telah mengatur <strong>DATABASE_URL</strong> di Environment Variables Vercel.
              </p>
              <button 
                onClick={fetchActivities}
                className="mt-4 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-bold transition-colors"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Judul Kegiatan</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Penyelenggara</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tahun</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tgl. Pengajuan</th>
                  {activeTab === 'Diproses' && (
                    <>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tgl. Perbaikan Terakhir</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Diproses oleh</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                    </>
                  )}
                  {activeTab === 'Selesai' && (
                    <>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tgl. Selesai</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Proses Pemeriksaan</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Surat Komitmen</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Diproses oleh</th>
                    </>
                  )}
                  {activeTab === 'Masuk' && (
                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Didelegasikan ke</th>
                  )}
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedActivities.length > 0 ? (
                  paginatedActivities.map((activity: any) => (
                    <tr key={activity.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="p-4">
                        <button 
                          onClick={() => setViewingActivity(activity)}
                          className="text-sm font-medium text-blue-600 hover:underline leading-relaxed text-left block max-w-md"
                        >
                          {activity.judul}
                        </button>
                        {activity.phone && (
                          <a 
                            href={`https://wa.me/${activity.phone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 mt-1"
                          >
                            <MessageCircle className="w-3 h-3" /> Hubungi via WA
                          </a>
                        )}
                      </td>
                      <td className="p-4 text-sm text-slate-600">{activity.penyelenggara}</td>
                      <td className="p-4 text-sm text-slate-600">{activity.tahun}</td>
                      <td className="p-4 text-sm text-slate-600 whitespace-nowrap">{activity.tglPengajuan}</td>
                      
                      {activeTab === 'Diproses' && (
                        <>
                          <td className="p-4 text-sm text-slate-600">{activity.tglPerbaikanTerakhir || '-'}</td>
                          <td className="p-4 text-sm text-slate-600">{activity.didelegasikanKe}</td>
                          <td className="p-4">
                            <StatusBadge status={activity.subStatus} />
                          </td>
                        </>
                      )}

                      {activeTab === 'Selesai' && (
                        <>
                          <td className="p-4 text-sm text-slate-600 whitespace-nowrap">{activity.tglSelesai || '-'}</td>
                          <td className="p-4 text-sm text-slate-600">{activity.prosesPemeriksaan || '-'}</td>
                          <td className="p-4">
                            <StatusBadge status={activity.subStatus} />
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${activity.suratKomitmen === 'Sudah' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                              {activity.suratKomitmen || 'Belum'}
                            </span>
                          </td>
                          <td className="p-4 text-sm text-slate-600">{activity.didelegasikanKe}</td>
                        </>
                      )}

                      {activeTab === 'Masuk' && (
                        <td className="p-4 text-sm text-slate-600">{activity.didelegasikanKe}</td>
                      )}

                      <td className="p-4">
                        <div className="flex justify-center gap-2">
                          {isEditMode && activity.status !== 'Selesai' && (
                            <button 
                              onClick={() => handleProceed(activity)}
                              className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          )}
                          {isEditMode ? (
                            <>
                              <button 
                                onClick={() => handleEdit(activity)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              >
                                <FileEdit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDelete(activity.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <a 
                              href={`https://wa.me/${(activity.phone || '6281234567890').replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Hubungi via WhatsApp"
                            >
                              <MessageCircle className="w-5 h-5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={10} className="p-12 text-center text-slate-400 italic">
                      Tidak ada data yang ditemukan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {filteredActivities.length > 0 && (
          <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-slate-500">
              Menampilkan <span className="font-bold text-slate-700">{(currentPage - 1) * entriesPerPage + 1}</span> sampai <span className="font-bold text-slate-700">{Math.min(currentPage * entriesPerPage, filteredActivities.length)}</span> dari <span className="font-bold text-slate-700">{filteredActivities.length}</span> data
            </p>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => setCurrentPage((prev: number) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-9 h-9 rounded text-sm font-bold transition-all ${
                    currentPage === pageNum
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-100'
                      : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button 
                onClick={() => setCurrentPage((prev: number) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SummaryCard = ({ 
  label, 
  count, 
  color, 
  icon: Icon, 
  isActive, 
  onClick 
}: { 
  label: string; 
  count: number; 
  color: string; 
  icon: any; 
  isActive: boolean;
  onClick: () => void;
}) => {
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative overflow-hidden rounded-lg p-4 cursor-pointer transition-all duration-200 border-2 ${isActive ? 'ring-2 ring-offset-2 ring-blue-500' : 'border-transparent'}`}
      style={{ backgroundColor: color }}
    >
      <div className="flex justify-between items-start relative z-10">
        <div>
          <h2 className="text-4xl font-bold text-white mb-1">{count}</h2>
          <p className="text-sm font-medium text-white/90">{label}</p>
        </div>
        <div className="p-2 bg-white/20 rounded-lg">
          <Icon className="w-8 h-8 text-white" />
        </div>
      </div>
      
      <div className="mt-4 flex items-center text-xs font-bold text-white/80 hover:text-white transition-colors">
        Lihat Detail <ChevronRight className="w-4 h-4 ml-1" />
      </div>

      <Icon className="absolute -right-4 -bottom-4 w-24 h-24 text-white/10 rotate-12" />
    </motion.div>
  );
};

const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode, maxWidth?: string }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`bg-white rounded-xl shadow-xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="p-6 border-b border-slate-100 flex justify-between items-center flex-shrink-0">
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          <div className="max-w-full">
            {children}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [activeView, setActiveView] = useState<'identifikasi' | 'rekomendasi'>('identifikasi');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedDinas, setSelectedDinas] = useState('Semua');
  
  const [activities, setActivities] = useState<Activity[]>([]);
  const [identifications, setIdentifications] = useState<Identification[]>([]);
  
  const [activeTab, setActiveTab] = useState<Status>('Masuk');
  const [searchTerm, setSearchTerm] = useState('');
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isIdentModalOpen, setIsIdentModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingIdentId, setEditingIdentId] = useState<string | null>(null);
  const [viewingActivity, setViewingActivity] = useState<Activity | null>(null);
  const [activeSubFilter, setActiveSubFilter] = useState<SubStatus | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Form State Rekomendasi
  const [formData, setFormData] = useState({
    judul: '',
    penyelenggara: '',
    tahun: 2026,
    tglPengajuan: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    didelegasikanKe: '',
    status: 'Masuk' as Status,
    subStatus: '' as SubStatus | '',
    suratKomitmen: 'Belum',
    tglPerbaikanTerakhir: '',
    tglSelesai: '',
    prosesPemeriksaan: '',
    phone: ''
  });

  // Form State Identifikasi
  const [identFormData, setIdentFormData] = useState({
    klPemda: '',
    indikatorTujuanRpjmd: '',
    romantik2025: '',
    judulKegiatan2025: '',
    periodeKegiatan: '',
    waktuKegiatanTerakhir: '',
    unitKerjaProdusenData: '',
    caraPengumpulanData: 1,
    dataIndikatorUtama: '',
    apakahDataPrioritas: 1,
    pemanfaatanData: 1,
    ket: 1
  });

  useEffect(() => {
    fetchActivities();
    fetchIdentifications();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, activeSubFilter, activeView]);

  // --- SUPABASE ACTIONS ---

  const fetchActivities = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from('activities')
        .select('*');

      if (error) throw error;
      setActivities(data as Activity[]);
    } catch (error: any) {
      console.error('Failed to fetch activities:', error);
      setFetchError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchIdentifications = async () => {
    try {
      const { data, error } = await supabase
        .from('identifications')
        .select('*');
      
      if (error) throw error;
      setIdentifications(data as Identification[]);
    } catch (error: any) {
      console.error('Failed to fetch identifications:', error);
    }
  };

  const handleUpdate = async (id: string, updates: Partial<Activity>) => {
    if (!id) return;

    // Convert empty strings to null for optional fields if needed
    const cleanUpdates = { ...updates };
    if ((cleanUpdates as any).subStatus === '') {
      (cleanUpdates as any).subStatus = null;
    }

    try {
      const { data, error } = await supabase
        .from('activities')
        .update(cleanUpdates)
        .eq('id', id)
        .select();

      if (error) throw error;

      if (data) {
        setActivities(prev => prev.map(a => a.id === id ? (data[0] as Activity) : a));
      }
    } catch (error: any) {
      console.error('Failed to update activity:', error);
      alert('Gagal update data: ' + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
    try {
      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setActivities(prev => prev.filter(a => a.id !== id));
    } catch (error: any) {
      console.error('Failed to delete activity:', error);
      alert('Gagal menghapus data: ' + error.message);
    }
  };

  const handleDeleteIdent = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data identifikasi ini?')) return;
    try {
      const { error } = await supabase
        .from('identifications')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setIdentifications(prev => prev.filter(i => i.id !== id));
    } catch (error: any) {
      console.error('Failed to delete identification:', error);
      alert('Gagal menghapus data identifikasi: ' + error.message);
    }
  };

  const handleProceed = async (activity: Activity) => {
    let nextStatus: Status = activity.status;
    let nextSubStatus: SubStatus | undefined = activity.subStatus;

    if (activity.status === 'Masuk') {
      nextStatus = 'Diproses';
      nextSubStatus = 'pemeriksaan';
    } else if (activity.status === 'Diproses') {
      nextStatus = 'Selesai';
      nextSubStatus = 'layak';
    }

    await handleUpdate(activity.id, { 
      status: nextStatus, 
      subStatus: nextSubStatus 
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        // UPDATE EXISTING
        await handleUpdate(editingId, {
          ...formData,
          subStatus: formData.subStatus === '' ? null : formData.subStatus,
          tglPerbaikanTerakhir: formData.tglPerbaikanTerakhir || null,
          tglSelesai: formData.tglSelesai || null,
          prosesPemeriksaan: formData.prosesPemeriksaan || null,
          phone: formData.phone || null
        } as any);
        
        setIsModalOpen(false);
        resetForm();
      } else {
        // CREATE NEW
        const newPayload = {
          judul: formData.judul,
          penyelenggara: formData.penyelenggara,
          tahun: formData.tahun,
          tglPengajuan: formData.tglPengajuan,
          didelegasikanKe: formData.didelegasikanKe,
          status: formData.status,
          subStatus: formData.subStatus === '' ? null : formData.subStatus,
          suratKomitmen: formData.suratKomitmen || 'Belum',
          tglPerbaikanTerakhir: formData.tglPerbaikanTerakhir || null,
          tglSelesai: formData.tglSelesai || null,
          prosesPemeriksaan: formData.prosesPemeriksaan || null,
          phone: formData.phone || null
        };

        const { data, error } = await supabase
          .from('activities')
          .insert([newPayload])
          .select();

        if (error) throw error;

        if (data) {
          setActivities(prev => [...prev, data[0] as Activity]);
          setIsModalOpen(false);
          resetForm();
        }
      }
    } catch (error: any) {
      console.error('Failed to save activity:', error);
      alert('Gagal menyimpan data: ' + error.message);
    }
  };

  const handleIdentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingIdentId) {
        // UPDATE EXISTING
        const { data, error } = await supabase
          .from('identifications')
          .update(identFormData)
          .eq('id', editingIdentId)
          .select();

        if (error) throw error;

        if (data) {
          setIdentifications(prev => prev.map(i => i.id === editingIdentId ? (data[0] as Identification) : i));
          setIsIdentModalOpen(false);
          resetIdentForm();
        }
      } else {
        // CREATE NEW
        const { data, error } = await supabase
          .from('identifications')
          .insert([identFormData])
          .select();

        if (error) throw error;

        if (data) {
          setIdentifications(prev => [...prev, data[0] as Identification]);
          setIsIdentModalOpen(false);
          resetIdentForm();
        }
      }
    } catch (error: any) {
      console.error('Failed to save identification:', error);
      alert('Gagal menyimpan data identifikasi: ' + error.message);
    }
  };

  // --- LOGIC HELPERS ---

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      judul: '',
      penyelenggara: '',
      tahun: 2026,
      tglPengajuan: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      didelegasikanKe: '',
      status: 'Masuk',
      subStatus: '',
      suratKomitmen: 'Belum',
      tglPerbaikanTerakhir: '',
      tglSelesai: '',
      prosesPemeriksaan: '',
      phone: ''
    });
  };

  const resetIdentForm = () => {
    setEditingIdentId(null);
    setIdentFormData({
      klPemda: '',
      indikatorTujuanRpjmd: '',
      romantik2025: '',
      judulKegiatan2025: '',
      periodeKegiatan: '',
      waktuKegiatanTerakhir: '',
      unitKerjaProdusenData: '',
      caraPengumpulanData: 1,
      dataIndikatorUtama: '',
      apakahDataPrioritas: 1,
      pemanfaatanData: 1,
      ket: 1
    });
  };

  const handleEdit = (activity: Activity) => {
    setEditingId(activity.id);
    setFormData({
      judul: activity.judul,
      penyelenggara: activity.penyelenggara,
      tahun: activity.tahun,
      tglPengajuan: activity.tglPengajuan,
      didelegasikanKe: activity.didelegasikanKe,
      status: activity.status,
      subStatus: activity.subStatus || '',
      suratKomitmen: activity.suratKomitmen || 'Belum',
      tglPerbaikanTerakhir: activity.tglPerbaikanTerakhir || '',
      tglSelesai: activity.tglSelesai || '',
      prosesPemeriksaan: activity.prosesPemeriksaan || '',
      phone: activity.phone || ''
    });
    setIsModalOpen(true);
  };

  const handleEditIdent = (ident: Identification) => {
    setEditingIdentId(ident.id);
    setIdentFormData({
      klPemda: ident.klPemda,
      indikatorTujuanRpjmd: ident.indikatorTujuanRpjmd,
      romantik2025: ident.romantik2025,
      judulKegiatan2025: ident.judulKegiatan2025,
      periodeKegiatan: ident.periodeKegiatan,
      waktuKegiatanTerakhir: ident.waktuKegiatanTerakhir,
      unitKerjaProdusenData: ident.unitKerjaProdusenData,
      caraPengumpulanData: ident.caraPengumpulanData,
      dataIndikatorUtama: ident.dataIndikatorUtama,
      apakahDataPrioritas: ident.apakahDataPrioritas,
      pemanfaatanData: ident.pemanfaatanData,
      ket: ident.ket
    });
    setIsIdentModalOpen(true);
  };

  const filteredActivities = useMemo(() => {
    return activities.filter(activity => {
      const matchesTab = activity.status === activeTab;
      const matchesSubFilter = activeSubFilter === 'all' || activity.subStatus === activeSubFilter;
      const matchesSearch = (activity.judul || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
                           (activity.penyelenggara || '').toLowerCase().includes((searchTerm || '').toLowerCase());
      return matchesTab && matchesSubFilter && matchesSearch;
    });
  }, [activities, activeTab, searchTerm, activeSubFilter]);

  const stats = useMemo(() => {
    const counts = {
      Masuk: activities.filter(a => a.status === 'Masuk').length,
      Diproses: activities.filter(a => a.status === 'Diproses').length,
      Selesai: activities.filter(a => a.status === 'Selesai').length,
    };

    const subCounts = {
      pemeriksaan: activities.filter(a => a.subStatus === 'pemeriksaan').length,
      perbaikan: activities.filter(a => a.subStatus === 'perbaikan').length,
      pengesahan: activities.filter(a => a.subStatus === 'pengesahan').length,
      penerbitan: activities.filter(a => a.subStatus === 'penerbitan').length,
      layak: activities.filter(a => a.subStatus === 'layak').length,
      ditolak: activities.filter(a => a.subStatus === 'ditolak').length,
      dibatalkan: activities.filter(a => a.subStatus === 'dibatalkan').length,
    };

    return { counts, subCounts };
  }, [activities]);

  const totalPages = Math.ceil(filteredActivities.length / entriesPerPage);
  const paginatedActivities = useMemo(() => {
    const startIndex = (currentPage - 1) * entriesPerPage;
    return filteredActivities.slice(startIndex, startIndex + entriesPerPage);
  }, [filteredActivities, currentPage, entriesPerPage]);

  const uniqueDelegates = useMemo(() => {
    const delegates = activities.map(a => a.didelegasikanKe).filter(Boolean);
    return Array.from(new Set(delegates));
  }, [activities]);

  const delegatePhoneMap = useMemo(() => {
    const map: Record<string, string> = {};
    activities.forEach(a => {
      if (a.didelegasikanKe && a.phone) {
        map[a.didelegasikanKe] = a.phone;
      }
    });
    return map;
  }, [activities]);

  const uniquePhones = useMemo(() => {
    const phones = activities.map(a => a.phone).filter(Boolean);
    return Array.from(new Set(phones));
  }, [activities]);

  const renderCards = () => {
    if (activeTab === 'Diproses') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <SummaryCard 
            label="Semua Diproses" 
            count={stats.counts.Diproses} 
            color="#4b5563" 
            icon={FileText} 
            isActive={activeSubFilter === 'all'} 
            onClick={() => setActiveSubFilter('all')} 
          />
          <SummaryCard 
            label="Pemeriksaan" 
            count={stats.subCounts.pemeriksaan} 
            color="#0891b2" 
            icon={Search} 
            isActive={activeSubFilter === 'pemeriksaan'} 
            onClick={() => setActiveSubFilter('pemeriksaan')} 
          />
          <SummaryCard 
            label="Perbaikan" 
            count={stats.subCounts.perbaikan} 
            color="#eab308" 
            icon={FileEdit} 
            isActive={activeSubFilter === 'perbaikan'} 
            onClick={() => setActiveSubFilter('perbaikan')} 
          />
          <SummaryCard 
            label="Pengesahan" 
            count={stats.subCounts.pengesahan} 
            color="#2563eb" 
            icon={FileCheck} 
            isActive={activeSubFilter === 'pengesahan'} 
            onClick={() => setActiveSubFilter('pengesahan')} 
          />
          <SummaryCard 
            label="Penerbitan" 
            count={stats.subCounts.penerbitan} 
            color="#16a34a" 
            icon={Send} 
            isActive={activeSubFilter === 'penerbitan'} 
            onClick={() => setActiveSubFilter('penerbitan')} 
          />
        </div>
      );
    }
    if (activeTab === 'Selesai') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <SummaryCard 
            label="Semua Selesai" 
            count={stats.counts.Selesai} 
            color="#4b5563" 
            icon={FileText} 
            isActive={activeSubFilter === 'all'} 
            onClick={() => setActiveSubFilter('all')} 
          />
          <SummaryCard 
            label="Layak" 
            count={stats.subCounts.layak} 
            color="#16a34a" 
            icon={CheckCircle2} 
            isActive={activeSubFilter === 'layak'} 
            onClick={() => setActiveSubFilter('layak')} 
          />
          <SummaryCard 
            label="Ditolak" 
            count={stats.subCounts.ditolak} 
            color="#dc2626" 
            icon={XCircle} 
            isActive={activeSubFilter === 'ditolak'} 
            onClick={() => setActiveSubFilter('ditolak')} 
          />
          <SummaryCard 
            label="Dibatalkan" 
            count={stats.subCounts.dibatalkan} 
            color="#334155" 
            icon={Ban} 
            isActive={activeSubFilter === 'dibatalkan'} 
            onClick={() => setActiveSubFilter('dibatalkan')} 
          />
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex h-screen bg-[#0f172a] overflow-hidden font-sans">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="relative bg-[#0f172a] border-r border-white/5 flex flex-col z-40"
      >
        <div className="p-6 flex items-center justify-between">
          <AnimatePresence mode="wait">
            {isSidebarOpen && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-3"
              >
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-600/20">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <span className="font-bold text-white tracking-tight text-lg">ROMANTIK</span>
              </motion.div>
            )}
          </AnimatePresence>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-white/5 rounded-lg text-slate-400 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
          <div className="mb-4">
            <p className={`px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ${!isSidebarOpen && 'text-center'}`}>
              {isSidebarOpen ? 'Main Menu' : '•••'}
            </p>
            <SidebarItem 
              icon={LayoutDashboard} 
              label="Identifikasi" 
              isActive={activeView === 'identifikasi'} 
              isOpen={isSidebarOpen}
              onClick={() => setActiveView('identifikasi')}
            />
            <SidebarItem 
              icon={ClipboardList} 
              label="Rekomendasi" 
              isActive={activeView === 'rekomendasi'} 
              isOpen={isSidebarOpen}
              onClick={() => setActiveView('rekomendasi')}
            />
          </div>
        </div>

        <div className="p-4 border-t border-white/5">
          <button 
            onClick={() => isEditMode ? setIsEditMode(false) : setIsPasswordModalOpen(true)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${
              isEditMode 
                ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20' 
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            {isEditMode ? <LockOpen className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            {isSidebarOpen && <span className="text-sm font-medium">{isEditMode ? 'Mode Edit Aktif' : 'Aktifkan Edit'}</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-[#f8fafc]">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-slate-800">
              Dashboard Romantik <span className="text-blue-600 uppercase">Kabupaten Madiun</span>
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Sistem Informasi Rekomendasi Kegiatan Statistik</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-bold text-slate-700">Admin BPS</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kabupaten Madiun</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center">
              <FileText className="w-5 h-5 text-slate-400" />
            </div>
          </div>
        </header>

        <div className="p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {activeView === 'rekomendasi' ? (
                <RekomendasiView 
                  activities={activities}
                  filteredActivities={filteredActivities}
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  entriesPerPage={entriesPerPage}
                  setEntriesPerPage={setEntriesPerPage}
                  isLoading={isLoading}
                  fetchError={fetchError}
                  stats={stats}
                  activeSubFilter={activeSubFilter}
                  setActiveSubFilter={setActiveSubFilter}
                  currentPage={currentPage}
                  setCurrentPage={setCurrentPage}
                  totalPages={totalPages}
                  paginatedActivities={paginatedActivities}
                  handleEdit={handleEdit}
                  handleDelete={handleDelete}
                  handleProceed={handleProceed}
                  setViewingActivity={setViewingActivity}
                  setIsModalOpen={setIsModalOpen}
                  fetchActivities={fetchActivities}
                  isEditMode={isEditMode}
                  renderCards={renderCards}
                />
              ) : (
                <IdentifikasiView 
                  identifications={identifications}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  entriesPerPage={entriesPerPage}
                  setEntriesPerPage={setEntriesPerPage}
                  handleEdit={handleEditIdent}
                  handleDelete={handleDeleteIdent}
                  setIsModalOpen={setIsIdentModalOpen}
                  isEditMode={isEditMode}
                  selectedDinas={selectedDinas}
                  setSelectedDinas={setSelectedDinas}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

      {/* Modal Add/Edit Rekomendasi */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => { setIsModalOpen(false); resetForm(); }} 
        title={editingId ? 'Edit Rekomendasi' : 'Tambah Rekomendasi Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Judul Kegiatan</label>
            <textarea 
              required
              rows={3}
              value={formData.judul}
              onChange={(e) => setFormData({...formData, judul: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              placeholder="Masukkan judul kegiatan..."
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Penyelenggara</label>
              <input 
                required
                type="text" 
                value={formData.penyelenggara}
                onChange={(e) => setFormData({...formData, penyelenggara: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Tahun</label>
              <input 
                required
                type="number" 
                value={formData.tahun}
                onChange={(e) => setFormData({...formData, tahun: parseInt(e.target.value)})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Didelegasikan Ke</label>
              <input 
                required
                type="text" 
                value={formData.didelegasikanKe}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({...formData, didelegasikanKe: val, phone: delegatePhoneMap[val] || formData.phone});
                }}
                list="delegates-list"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
              <datalist id="delegates-list">
                {uniqueDelegates.map(d => <option key={d} value={d} />)}
              </datalist>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Nomor WhatsApp</label>
              <input 
                type="text" 
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                list="phones-list"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
                placeholder="628..."
              />
              <datalist id="phones-list">
                {uniquePhones.map(p => <option key={p} value={p} />)}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Status Utama</label>
              <select 
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value as Status})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              >
                <option value="Masuk">Masuk</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Sub Status</label>
              <select 
                value={formData.subStatus}
                onChange={(e) => setFormData({...formData, subStatus: e.target.value as SubStatus})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              >
                <option value="">Pilih Sub Status...</option>
                <option value="pemeriksaan">Pemeriksaan</option>
                <option value="perbaikan">Perbaikan</option>
                <option value="pengesahan">Pengesahan</option>
                <option value="penerbitan">Penerbitan</option>
                <option value="layak">Layak</option>
                <option value="ditolak">Ditolak</option>
                <option value="dibatalkan">Dibatalkan</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
              className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-bold text-sm hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button 
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20"
            >
              {editingId ? 'Simpan Perubahan' : 'Tambah Data'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => {
          setIsPasswordModalOpen(false);
          setPasswordInput('');
        }}
        title="Aktivasi Mode Edit"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Masukkan password untuk mengaktifkan fitur edit data.</p>
          <input 
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (passwordInput === 'admin') {
                  setIsEditMode(true);
                  setIsPasswordModalOpen(false);
                  setPasswordInput('');
                } else {
                  alert('Password salah!');
                }
              }
            }}
            className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Password..."
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <button 
              onClick={() => {
                setIsPasswordModalOpen(false);
                setPasswordInput('');
              }}
              className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button 
              onClick={() => {
                if (passwordInput === 'admin') {
                  setIsEditMode(true);
                  setIsPasswordModalOpen(false);
                  setPasswordInput('');
                } else {
                  alert('Password salah!');
                }
              }}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors"
            >
              Aktifkan
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Add/Edit Identifikasi */}
      <Modal 
        isOpen={isIdentModalOpen} 
        onClose={() => { setIsIdentModalOpen(false); resetIdentForm(); }} 
        title={editingIdentId ? 'Edit Identifikasi' : 'Tambah Identifikasi Baru'}
      >
        <form onSubmit={handleIdentSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Dinas / Instansi (K/L/Pemda)</label>
            <select 
              required
              value={identFormData.klPemda}
              onChange={(e) => setIdentFormData({...identFormData, klPemda: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
            >
              <option value="">Pilih Dinas...</option>
              {DINAS_LIST.filter(d => d !== 'Semua').map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Indikator Tujuan RPJMD</label>
            <textarea 
              required
              rows={2}
              value={identFormData.indikatorTujuanRpjmd}
              onChange={(e) => setIdentFormData({...identFormData, indikatorTujuanRpjmd: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Romantik 2025</label>
              <input 
                type="text" 
                value={identFormData.romantik2025}
                onChange={(e) => setIdentFormData({...identFormData, romantik2025: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Judul Kegiatan 2025</label>
              <input 
                type="text" 
                value={identFormData.judulKegiatan2025}
                onChange={(e) => setIdentFormData({...identFormData, judulKegiatan2025: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Periode Kegiatan</label>
              <input 
                type="text" 
                value={identFormData.periodeKegiatan}
                onChange={(e) => setIdentFormData({...identFormData, periodeKegiatan: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Waktu Kegiatan Terakhir</label>
              <input 
                type="text" 
                value={identFormData.waktuKegiatanTerakhir}
                onChange={(e) => setIdentFormData({...identFormData, waktuKegiatanTerakhir: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Unit Kerja Produsen Data</label>
            <input 
              type="text" 
              value={identFormData.unitKerjaProdusenData}
              onChange={(e) => setIdentFormData({...identFormData, unitKerjaProdusenData: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Cara Pengumpulan Data</label>
              <select 
                value={identFormData.caraPengumpulanData}
                onChange={(e) => setIdentFormData({...identFormData, caraPengumpulanData: parseInt(e.target.value)})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              >
                <option value={1}>Pencacahan Lengkap</option>
                <option value={2}>Survei Sampel</option>
                <option value={3}>Kompilasi Produk Administrasi</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Apakah Data Prioritas?</label>
              <select 
                value={identFormData.apakahDataPrioritas}
                onChange={(e) => setIdentFormData({...identFormData, apakahDataPrioritas: parseInt(e.target.value)})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
              >
                <option value={1}>Ya</option>
                <option value={2}>Tidak</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button"
              onClick={() => { setIsIdentModalOpen(false); resetIdentForm(); }}
              className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-bold text-sm hover:bg-slate-50 transition-colors"
            >
              Batal
            </button>
            <button 
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20"
            >
              {editingIdentId ? 'Simpan Perubahan' : 'Tambah Data'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail */}
      <Modal 
        isOpen={!!viewingActivity} 
        onClose={() => setViewingActivity(null)} 
        title="Detail Kegiatan"
      >
        {viewingActivity && (
          <div className="space-y-6">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <h4 className="text-base font-bold text-slate-800 mb-2">{viewingActivity.judul}</h4>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                  viewingActivity.status === 'Masuk' ? 'bg-blue-100 text-blue-700' :
                  viewingActivity.status === 'Diproses' ? 'bg-orange-100 text-orange-700' :
                  'bg-emerald-100 text-emerald-700'
                }`}>
                  {viewingActivity.status}
                </span>
                <StatusBadge status={viewingActivity.subStatus} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <DetailItem label="Penyelenggara" value={viewingActivity.penyelenggara} />
              <DetailItem label="Tahun" value={viewingActivity.tahun.toString()} />
              <DetailItem label="Tanggal Pengajuan" value={viewingActivity.tglPengajuan} />
              <DetailItem label="Didelegasikan Ke" value={viewingActivity.didelegasikanKe} />
              {viewingActivity.phone && (
                 <DetailItem label="Nomor WhatsApp" value={viewingActivity.phone} />
              )}
              <DetailItem label="Surat Komitmen" value={viewingActivity.suratKomitmen || '-'} />
              {viewingActivity.tglPerbaikanTerakhir && (
                <DetailItem label="Perbaikan Terakhir" value={viewingActivity.tglPerbaikanTerakhir} />
              )}
              {viewingActivity.tglSelesai && (
                <DetailItem label="Tanggal Selesai" value={viewingActivity.tglSelesai} />
              )}
              {viewingActivity.prosesPemeriksaan && (
                <DetailItem label="Lama Pemeriksaan" value={viewingActivity.prosesPemeriksaan} />
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button 
                onClick={() => setViewingActivity(null)}
                className="px-6 py-2 bg-slate-800 text-white rounded-lg font-bold text-sm hover:bg-slate-900 transition-colors"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const DetailItem = ({ label, value, fullWidth = false }: { label: string, value: string, fullWidth?: boolean }) => (
  <div className={fullWidth ? 'md:col-span-2' : ''}>
    <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">{label}</label>
    <p className="text-sm text-slate-700 font-medium leading-relaxed">{value}</p>
  </div>
);
