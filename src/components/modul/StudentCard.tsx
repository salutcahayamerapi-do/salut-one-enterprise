import React from 'react';
import {
  MapPin,
  Phone,
  Copy,
  MessageCircle,
  PhoneCall,
  Map,
  Truck,
  CheckCircle2,
  Package,
  Printer,
  Eye,
  FileText,
  DollarSign,
  AlertCircle,
  HelpCircle,
  RefreshCw
} from 'lucide-react';
import { Student } from '../../types';

interface StudentCardProps {
  key?: any;
  student: Student;
  isSelected: boolean;
  onSelect: () => void;
  onCopy: (text: string, label: string, e?: React.MouseEvent) => void;
  onMarkAsSent: (student: Student, e?: React.MouseEvent) => void;
  onMarkAsReceived: (student: Student, e?: React.MouseEvent) => void;
  onMarkAsPending: (student: Student, e?: React.MouseEvent) => void;
  onPrintLabel: (student: Student) => void;
}

export default function StudentCard({
  student,
  isSelected,
  onSelect,
  onCopy,
  onMarkAsSent,
  onMarkAsReceived,
  onMarkAsPending,
  onPrintLabel
}: StudentCardProps) {
  const payModul = student.paymentModul || { nominal: 50000, status: 'Belum Bayar' };

  const getShipmentDate = () => {
    return student.tanggalKirim ? new Date(student.tanggalKirim).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Belum Dikirim';
  };

  const getEstimatedArrival = () => {
    if (student.statusModul === 'Modul Diterima' && student.tanggalDiterima) {
      return new Date(student.tanggalDiterima).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ' (Diterima)';
    }
    if (student.tanggalKirim) {
      const shipDate = new Date(student.tanggalKirim);
      shipDate.setDate(shipDate.getDate() + 3); // Estimate 3 days
      return shipDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ' (Estimasi)';
    }
    return '-';
  };

  // Generate a beautiful gradient background for the initials avatar
  const getAvatarGradient = (id: string) => {
    const lastDigit = parseInt(id.slice(-1)) || 0;
    const gradients = [
      'from-[#005BAC] to-[#1976D2]',
      'from-[#1976D2] to-sky-500',
      'from-[#005BAC] to-[#FFC72C]',
      'from-indigo-600 to-[#1976D2]',
      'from-[#005BAC] to-[#8B5CF6]',
      'from-emerald-600 to-teal-500',
      'from-amber-600 to-yellow-500',
      'from-purple-600 to-indigo-500',
      'from-blue-700 to-[#005BAC]',
      'from-slate-700 to-slate-500'
    ];
    return gradients[lastDigit % gradients.length];
  };

  // Get full shipping address string
  const getFullAlamat = (): string => {
    const parts = [
      student.alamat,
      student.desa ? `Desa/Kel. ${student.desa}` : '',
      student.kecamatan ? `Kec. ${student.kecamatan}` : '',
      student.kabupaten ? `Kab/Kota ${student.kabupaten}` : '',
      student.provinsi ? `Prov. ${student.provinsi}` : '',
      student.kodePos ? `(${student.kodePos})` : ''
    ];
    return parts.filter(p => p && p.trim() !== '').join(', ') || 'Alamat belum dilengkapi';
  };

  // Courier logo mock based on name
  const getCourierColor = (name?: string) => {
    const courier = (name || payModul.kurir || 'POS Indonesia').toLowerCase();
    if (courier.includes('pos')) return 'bg-orange-500 text-white';
    if (courier.includes('jne')) return 'bg-blue-600 text-white';
    if (courier.includes('j&t') || courier.includes('jnt')) return 'bg-red-600 text-white';
    if (courier.includes('sicepat')) return 'bg-red-500 text-white';
    if (courier.includes('paxel')) return 'bg-[#4A247A] text-white';
    return 'bg-slate-700 text-white';
  };

  // Rendering of Payment Status Badges
  // Height 38px, rounded 999px, icon + text
  const renderPaymentBadge = () => {
    const status = payModul.status || 'Belum Bayar';
    if (status === 'Lunas') {
      return (
        <div className="h-[38px] px-4 bg-[#EAFBEF] text-[#16A34A] border border-green-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>Lunas (Paid)</span>
        </div>
      );
    } else if (status === 'Sebagian') {
      return (
        <div className="h-[38px] px-4 bg-amber-50 text-[#F59E0B] border border-amber-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <AlertCircle className="w-4 h-4 text-[#F59E0B]" />
          <span>Sebagian (Waiting)</span>
        </div>
      );
    } else if (status.toLowerCase().includes('refund')) {
      return (
        <div className="h-[38px] px-4 bg-slate-100 text-slate-600 border border-slate-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          <span>Refund (Gray)</span>
        </div>
      );
    } else {
      return (
        <div className="h-[38px] px-4 bg-red-50 text-[#DC2626] border border-red-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <AlertCircle className="w-4 h-4 text-[#DC2626]" />
          <span>Belum Bayar</span>
        </div>
      );
    }
  };

  // Rendering of Shipment Status Badges
  // Preparing (Blue), Packed (Orange), Shipped (Purple), Delivered (Green), Returned (Gray), Problem (Red)
  const renderShipmentBadge = () => {
    const status = student.statusModul || 'Belum Dikirim';
    const isReturned = payModul.keterangan?.toLowerCase().includes('retur') || student.resiPengiriman?.startsWith('RET');

    if (isReturned) {
      return (
        <div className="h-[38px] px-4 bg-slate-100 text-slate-700 border border-slate-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <RefreshCw className="w-4 h-4" />
          <span>Returned (Retur)</span>
        </div>
      );
    }

    if (status === 'Modul Diterima') {
      return (
        <div className="h-[38px] px-4 bg-emerald-50 text-[#16A34A] border border-emerald-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <CheckCircle2 className="w-4 h-4" />
          <span>Delivered</span>
        </div>
      );
    } else if (status === 'Modul Dikirim') {
      return (
        <div className="h-[38px] px-4 bg-purple-50 text-[#8B5CF6] border border-purple-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <Truck className="w-4 h-4" />
          <span>Shipped</span>
        </div>
      );
    } else {
      // Belum Dikirim (Preparing: Blue, Packed: Orange if it has cost or detail)
      const isPacked = payModul.nominal > 0 && payModul.status === 'Lunas';
      if (isPacked) {
        return (
          <div className="h-[38px] px-4 bg-orange-50 text-orange-600 border border-orange-200 rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
            <Package className="w-4 h-4" />
            <span>Packed</span>
          </div>
        );
      }
      return (
        <div className="h-[38px] px-4 bg-[#EAF4FF] text-[#005BAC] border border-[#E3EBF5] rounded-full flex items-center space-x-2 text-[11px] font-bold uppercase tracking-wider">
          <Package className="w-4 h-4" />
          <span>Preparing</span>
        </div>
      );
    }
  };

  const trackingResi = student.resiPengiriman || payModul.resi;
  const courierName = student.ekspedisi || payModul.kurir || 'POS Indonesia';

  return (
    <div
      onClick={onSelect}
      className={`relative bg-white border rounded-[24px] p-6 shadow-[0_12px_35px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[0_16px_40px_rgba(0,0,0,0.08)] cursor-pointer select-none group flex flex-col justify-between ${
        isSelected ? 'border-[#005BAC] ring-2 ring-[#005BAC]/20' : 'border-[#E3EBF5]'
      }`}
    >
      {/* Decorative Selected Accent Bar */}
      <div
        className={`absolute left-0 top-6 bottom-6 w-1.5 rounded-r-lg bg-[#005BAC] transition-all duration-300 ${
          isSelected ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="space-y-4">
        {/* TOP META ROW */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            {/* Gradient Initials Avatar */}
            <div className={`w-14 h-14 rounded-full bg-gradient-to-br ${getAvatarGradient(student.id)} flex items-center justify-center text-white font-extrabold text-base shadow-sm ring-4 ring-slate-50`}>
              {student.nama.substring(0, 2).toUpperCase()}
            </div>
            
            <div className="min-w-0">
              <h4 className="font-extrabold text-[#1F2937] text-base leading-tight group-hover:text-[#005BAC] transition-colors truncate max-w-[260px]" title={student.nama}>
                {student.nama}
              </h4>
              <div className="flex items-center space-x-2 mt-1">
                <span className="font-mono text-xs font-bold text-[#64748B]">NIM: {student.id}</span>
                <button
                  onClick={(e) => onCopy(student.id, 'NIM', e)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-[#005BAC] transition-colors"
                  title="Copy NIM"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-[11px] text-[#64748B] font-bold bg-[#F6F9FC] px-2.5 py-1 rounded-md mt-1.5 inline-block">
                {student.prodi} • Semester {student.semester}
              </span>
            </div>
          </div>
        </div>

        {/* DETAILS SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
          {/* Left part: Address & Contacts */}
          <div className="space-y-2">
            <div className="flex items-start space-x-2 text-[#1F2937]">
              <MapPin className="w-4 h-4 text-[#1976D2] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider block">DEL_ADDRESS</span>
                <p className="font-medium line-clamp-2 text-[#1F2937] mt-0.5 leading-relaxed" title={getFullAlamat()}>
                  {getFullAlamat()}
                </p>
                <button
                  onClick={(e) => onCopy(getFullAlamat(), 'Alamat Lengkap', e)}
                  className="mt-1 text-[10px] text-[#1976D2] hover:underline font-bold flex items-center space-x-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy Address</span>
                </button>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-mono font-bold text-gray-700">{student.telepon}</span>
            </div>
          </div>

          {/* Right part: Courier Label & Waybill */}
          <div className="bg-[#F6F9FC] border border-[#E3EBF5] p-3 rounded-2xl flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded ${getCourierColor(courierName)}`}>
                  {courierName.split(' ')[0]}
                </span>
                <span className="text-[11px] font-bold text-[#1F2937]">{courierName}</span>
              </div>
              <span className="text-[10px] text-[#64748B] font-semibold">
                {student.statusModul === 'Modul Diterima' ? 'Arrived' : 'In Transit'}
              </span>
            </div>

            <div className="mt-2.5">
              <span className="text-[9px] text-[#64748B] font-bold uppercase tracking-wider block">Tracking Waybill Resi</span>
              {trackingResi ? (
                <div className="flex items-center space-x-2 mt-0.5">
                  <span className="font-mono text-xs font-black text-slate-800 tracking-wider">
                    {trackingResi}
                  </span>
                  <button
                    onClick={(e) => onCopy(trackingResi, 'Resi', e)}
                    className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-800 transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-gray-400 italic block mt-0.5">Awaiting Resi waybill...</span>
              )}
            </div>

            {/* Track Shipment Trigger */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (trackingResi) {
                  onCopy(trackingResi, 'Nomor Resi', e);
                  window.open(`https://www.posindonesia.co.id/id/tracking`, '_blank');
                } else {
                  onCopy(student.id, 'NIM', e);
                }
              }}
              className="mt-2 w-full h-7 bg-white hover:bg-[#EAF4FF] border border-[#E3EBF5] text-[#005BAC] text-[10px] font-bold rounded-lg flex items-center justify-center space-x-1"
            >
              <Truck className="w-3.5 h-3.5 text-[#1976D2]" />
              <span>Track Shipment</span>
            </button>
          </div>
        </div>

        {/* LOGISTICS EXTRA INFO */}
        <div className="grid grid-cols-3 gap-4 pt-3.5 border-t border-slate-100/80 text-xs">
          <div>
            <span className="text-[#64748B] font-bold block text-[9.5px] uppercase tracking-wider">Shipment Date</span>
            <span className="font-extrabold text-slate-800 block mt-0.5">{getShipmentDate()}</span>
          </div>
          <div>
            <span className="text-[#64748B] font-bold block text-[9.5px] uppercase tracking-wider">Estimated Arrival</span>
            <span className="font-extrabold text-slate-800 block mt-0.5">{getEstimatedArrival()}</span>
          </div>
          <div>
            <span className="text-[#64748B] font-bold block text-[9.5px] uppercase tracking-wider">Notes</span>
            <span className="font-semibold text-slate-700 block mt-0.5 truncate" title={student.paymentModul?.keterangan || '-'}>
              {student.paymentModul?.keterangan || '-'}
            </span>
          </div>
        </div>
      </div>

      {/* FOOTER BAR WITH BADGES & QUICK ACTIONS */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Status badges */}
        <div className="flex items-center space-x-3 shrink-0">
          {renderShipmentBadge()}
        </div>

        {/* Quick action buttons (Icons only, rounded, hover animation) */}
        <div className="flex items-center gap-2 self-end sm:self-auto" onClick={(e) => e.stopPropagation()}>
          {/* View detail console */}
          <button
            onClick={onSelect}
            className="w-10 h-10 bg-slate-50 hover:bg-[#EAF4FF] text-slate-600 hover:text-[#005BAC] rounded-full flex items-center justify-center transition-all duration-200 border border-[#E3EBF5] shadow-xs active:scale-95"
            title="View Details"
          >
            <Eye className="w-4.5 h-4.5" />
          </button>

          {/* WhatsApp Direct */}
          <a
            href={`https://wa.me/${student.telepon.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 bg-slate-50 hover:bg-[#EAFBEF] text-slate-600 hover:text-[#16A34A] rounded-full flex items-center justify-center transition-all duration-200 border border-[#E3EBF5] shadow-xs active:scale-95"
            title="Send WhatsApp Message"
          >
            <MessageCircle className="w-4.5 h-4.5" />
          </a>

          {/* Print shipping parcel label */}
          <button
            onClick={() => onPrintLabel(student)}
            className="w-10 h-10 bg-slate-50 hover:bg-amber-50 text-slate-600 hover:text-amber-600 rounded-full flex items-center justify-center transition-all duration-200 border border-[#E3EBF5] shadow-xs active:scale-95"
            title="Print Parcel Label"
          >
            <Printer className="w-4.5 h-4.5" />
          </button>

          {/* Quick status transition */}
          {student.statusModul === 'Belum Dikirim' ? (
            <button
              onClick={(e) => onMarkAsSent(student, e)}
              className="w-10 h-10 bg-[#005BAC]/5 hover:bg-[#005BAC] text-[#005BAC] hover:text-white rounded-full flex items-center justify-center transition-all duration-200 border border-[#005BAC]/20 shadow-xs active:scale-95"
              title="Kirim Modul (Mark as Shipped)"
            >
              <Truck className="w-4.5 h-4.5" />
            </button>
          ) : student.statusModul === 'Modul Dikirim' ? (
            <button
              onClick={(e) => onMarkAsReceived(student, e)}
              className="w-10 h-10 bg-emerald-50 hover:bg-[#16A34A] text-[#16A34A] hover:text-white rounded-full flex items-center justify-center transition-all duration-200 border border-green-200 shadow-xs active:scale-95"
              title="Tandai Diterima (Mark as Delivered)"
            >
              <CheckCircle2 className="w-4.5 h-4.5" />
            </button>
          ) : (
            <button
              onClick={(e) => onMarkAsPending(student, e)}
              className="w-10 h-10 bg-slate-100 hover:bg-slate-800 text-slate-600 hover:text-white rounded-full flex items-center justify-center transition-all duration-200 border border-[#E3EBF5] shadow-xs active:scale-95"
              title="Setel Ulang (Reset Status)"
            >
              <RefreshCw className="w-4.5 h-4.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
