import React from 'react';
import { Clock, CreditCard, CheckCircle2, Truck, RefreshCw, BadgeCheck } from 'lucide-react';

interface KpiSummaryProps {
  stats: {
    pendingShipment: number;
    waitingPayment: number;
    delivered: number;
    inTransit: number;
    returned: number;
    completed: number;
  };
}

export default function KpiSummary({ stats }: KpiSummaryProps) {
  const cards = [
    {
      title: 'Total Students',
      value: (stats.completed + stats.pendingShipment + stats.inTransit + stats.returned).toLocaleString('id-ID'),
      sub: 'All registered logistics records',
      pct: '+14.2%',
      isUp: true,
      icon: BadgeCheck,
      color: 'text-[#005BAC] bg-[#EAF4FF]',
      borderColor: 'hover:border-[#005BAC]/40',
      sparkline: (
        <svg className="w-16 h-8 text-[#005BAC]" viewBox="0 0 100 30">
          <path d="M5 25 L 20 22 L 35 24 L 50 15 L 65 18 L 80 8 L 95 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    },
    {
      title: 'Ready To Ship',
      value: stats.pendingShipment.toLocaleString('id-ID'),
      sub: 'Awaiting dispatch packages',
      pct: '+4.5%',
      isUp: true,
      icon: Clock,
      color: 'text-[#1976D2] bg-[#EAF4FF]',
      borderColor: 'hover:border-[#1976D2]/40',
      sparkline: (
        <svg className="w-16 h-8 text-[#1976D2]" viewBox="0 0 100 30">
          <path d="M5 15 L 20 10 L 35 20 L 50 8 L 65 15 L 80 5 L 95 10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    },
    {
      title: 'Shipped',
      value: stats.inTransit.toLocaleString('id-ID'),
      sub: 'Packages currently in transit',
      pct: '+18.7%',
      isUp: true,
      icon: Truck,
      color: 'text-purple-600 bg-purple-50',
      borderColor: 'hover:border-purple-300',
      sparkline: (
        <svg className="w-16 h-8 text-[#8B5CF6]" viewBox="0 0 100 30">
          <path d="M5 20 L 20 18 L 35 25 L 50 12 L 65 15 L 80 5 L 95 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    },
    {
      title: 'Delivered',
      value: stats.delivered.toLocaleString('id-ID'),
      sub: 'Safe arrivals confirmed',
      pct: '+98.4%',
      isUp: true,
      icon: CheckCircle2,
      color: 'text-[#16A34A] bg-emerald-50',
      borderColor: 'hover:border-[#16A34A]/40',
      sparkline: (
        <svg className="w-16 h-8 text-[#16A34A]" viewBox="0 0 100 30">
          <path d="M5 22 L 20 20 L 35 15 L 50 10 L 65 8 L 80 6 L 95 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    },
    {
      title: 'Returned',
      value: stats.returned.toLocaleString('id-ID'),
      sub: 'Discrepancies / address errors',
      pct: '-0.4%',
      isUp: false,
      icon: RefreshCw,
      color: 'text-[#DC2626] bg-red-50',
      borderColor: 'hover:border-[#DC2626]/40',
      sparkline: (
        <svg className="w-16 h-8 text-[#DC2626]" viewBox="0 0 100 30">
          <path d="M5 28 L 20 27 L 35 28 L 50 26 L 65 27 L 80 28 L 95 28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div
            key={i}
            className={`bg-white border border-[#E3EBF5] p-6 rounded-[24px] shadow-[0_12px_35px_rgba(0,0,0,0.03)] flex flex-col justify-between hover:shadow-[0_16px_40px_rgba(0,91,172,0.08)] hover:-translate-y-2 transition-all duration-300 cursor-default border-l-4 border-l-[#E3EBF5] ${c.borderColor}`}
          >
            {/* Header portion */}
            <div className="flex items-start justify-between">
              <span className="text-[11px] text-[#64748B] font-bold uppercase tracking-wider">
                {c.title}
              </span>
              <span className={`p-2.5 rounded-xl shrink-0 ${c.color}`}>
                <Icon className="w-5 h-5" />
              </span>
            </div>

            {/* Content portion */}
            <div className="mt-4">
              <span className="text-2xl md:text-3xl font-black text-[#1F2937] tracking-tight block">
                {c.value}
              </span>
              <span className="text-[10px] text-[#64748B] font-medium block mt-1">
                {c.sub}
              </span>
            </div>

            {/* Sparkline & trend trend indicators */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-1.5">
                <span className={`text-[10.5px] font-extrabold px-2 py-0.5 rounded-md ${
                  c.isUp ? 'text-[#16A34A] bg-[#EAFBEF]' : 'text-[#DC2626] bg-[#FCEAEA]'
                }`}>
                  {c.pct}
                </span>
              </div>
              <div className="opacity-95 hover:opacity-100 transition-opacity">
                {c.sparkline}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
