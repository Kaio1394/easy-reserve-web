import React, { useMemo, useState } from 'react';
import type {
  EnvironmentGetDto,
  ReservationGetDto,
  ReservationHistoryGetDto,
} from '../types/api';
import { BarChart3, Clock, PieChart } from 'lucide-react';

interface OccupancyAnalyticsPanelProps {
  environments: EnvironmentGetDto[];
  reservations: ReservationGetDto[];
  reservationHistories: ReservationHistoryGetDto[];
}

type PeriodFilter = '7d' | '30d' | 'all';

export const OccupancyAnalyticsPanel: React.FC<OccupancyAnalyticsPanelProps> = ({
  environments,
  reservations,
  reservationHistories,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('30d');

  const cutoffDate = useMemo(() => {
    if (period === 'all') return null;
    const d = new Date();
    d.setDate(d.getDate() - (period === '7d' ? 7 : 30));
    return d;
  }, [period]);

  const filteredReservations = useMemo(() => {
    if (!cutoffDate) return reservations;
    return reservations.filter((r) => {
      const ref = new Date(r.startTime || r.createdAt);
      return !isNaN(ref.getTime()) && ref >= cutoffDate;
    });
  }, [reservations, cutoffDate]);

  const filteredHistories = useMemo(() => {
    if (!cutoffDate) return reservationHistories;
    return reservationHistories.filter((h) => {
      const ref = new Date(h.startTime || h.createdAt);
      return !isNaN(ref.getTime()) && ref >= cutoffDate;
    });
  }, [reservationHistories, cutoffDate]);

  // 1. Ranking de Ocupação por Ambiente (reservas + horas reservadas)
  const roomRanking = useMemo(() => {
    const statsMap = new Map<
      string,
      { id: string; name: string; count: number; hours: number; activeNow: number }
    >();

    environments.forEach((env) => {
      statsMap.set(env.id, {
        id: env.id,
        name: env.name,
        count: 0,
        hours: 0,
        activeNow: 0,
      });
    });

    filteredReservations.forEach((rv) => {
      if (rv.status === 'CANCELLED') return;
      const entry = statsMap.get(rv.environmentId) || {
        id: rv.environmentId,
        name: rv.environmentName || 'Ambiente',
        count: 0,
        hours: 0,
        activeNow: 0,
      };
      entry.count += 1;
      if (rv.status === 'ACTIVE') entry.activeNow += 1;

      if (rv.startTime && rv.endTime) {
        const diffMs = new Date(rv.endTime).getTime() - new Date(rv.startTime).getTime();
        if (diffMs > 0) {
          entry.hours += diffMs / (1000 * 60 * 60);
        }
      } else {
        entry.hours += 1;
      }
      statsMap.set(entry.id, entry);
    });

    const list = Array.from(statsMap.values()).sort(
      (a, b) => b.count - a.count || b.hours - a.hours
    );
    const maxCount = Math.max(1, ...list.map((i) => i.count));
    return { list, maxCount };
  }, [environments, filteredReservations]);

  // 2. Horários de Pico (07h às 22h)
  const hourlyDistribution = useMemo(() => {
    const hours = Array.from({ length: 16 }, (_, idx) => ({
      hour: idx + 7,
      label: `${String(idx + 7).padStart(2, '0')}h`,
      count: 0,
    }));

    filteredReservations.forEach((rv) => {
      if (rv.status === 'CANCELLED' || !rv.startTime) return;
      const start = new Date(rv.startTime);
      const end = rv.endTime ? new Date(rv.endTime) : new Date(start.getTime() + 3600000);
      if (isNaN(start.getTime())) return;

      const startHour = start.getHours();
      const endHour = Math.max(startHour + 1, end.getHours() + (end.getMinutes() > 0 ? 1 : 0));

      hours.forEach((slot) => {
        if (slot.hour >= startHour && slot.hour < endHour) {
          slot.count += 1;
        }
      });
    });

    const maxCount = Math.max(1, ...hours.map((h) => h.count));
    const peak = hours.reduce(
      (best, cur) => (cur.count > best.count ? cur : best),
      hours[0]
    );
    return { hours, maxCount, peak };
  }, [filteredReservations]);

  // 3. Status e Taxa de Cancelamento
  const statusBreakdown = useMemo(() => {
    const active = filteredReservations.filter((r) => r.status === 'ACTIVE').length;
    const completed = filteredReservations.filter((r) => r.status === 'COMPLETED').length;
    const cancelledFromResv = filteredReservations.filter((r) => r.status === 'CANCELLED').length;
    const cancelledFromHist = filteredHistories.filter((h) => h.action === 'CANCELLED').length;
    const cancelled = Math.max(cancelledFromResv, cancelledFromHist);
    const total = active + completed + cancelled;
    const cancelRate = total > 0 ? Math.round((cancelled / total) * 100) : 0;
    const effectiveRate = total > 0 ? 100 - cancelRate : 0;

    return { active, completed, cancelled, total, cancelRate, effectiveRate };
  }, [filteredReservations, filteredHistories]);

  return (
    <div className="bg-white border border-[#b8c2cc] rounded overflow-hidden">
      {/* Cabeçalho */}
      <div className="bg-[#f8f9fa] px-4 py-2.5 border-b border-[#b8c2cc] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#003366]" />
          <span className="text-xs font-bold text-[#003366] uppercase">
            Indicadores & Gráficos de Ocupação
          </span>
        </div>

        <div className="inline-flex rounded border border-[#ced4da] overflow-hidden text-[11px] bg-white">
          {(
            [
              { id: '7d', label: '7 dias' },
              { id: '30d', label: '30 dias' },
              { id: 'all', label: 'Tudo' },
            ] as { id: PeriodFilter; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-2.5 py-1 font-semibold transition cursor-pointer ${
                period === opt.id
                  ? 'bg-[#003366] text-white'
                  : 'text-[#495057] hover:bg-[#f1f5f9]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Gráfico 1: Ranking de Ambientes Mais Utilizados */}
        <div className="lg:col-span-5 border border-[#e2e8f0] rounded p-3.5 bg-[#fcfdfe]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#003366] uppercase">
              Ocupação por Ambiente
            </span>
            <span className="text-[10px] text-[#64748b] font-mono">
              {filteredReservations.filter((r) => r.status !== 'CANCELLED').length} reservas válidas
            </span>
          </div>

          {roomRanking.list.length === 0 ? (
            <p className="text-xs text-[#6c757d] py-6 text-center">
              Nenhum ambiente cadastrado ainda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {roomRanking.list.slice(0, 6).map((item, idx) => {
                const pct = Math.round((item.count / roomRanking.maxCount) * 100);
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1e293b] truncate pr-2">
                        {idx + 1}. {item.name}
                      </span>
                      <span className="font-mono text-[11px] text-[#003366] font-bold shrink-0">
                        {item.count}x ({item.hours.toFixed(1)}h)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#e2e8f0] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${item.count === 0 ? 0 : Math.max(8, pct)}%`,
                          backgroundColor: idx === 0 ? '#003366' : '#2b6cb0',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Gráfico 2: Horários de Pico */}
        <div className="lg:col-span-4 border border-[#e2e8f0] rounded p-3.5 bg-[#fcfdfe] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#003366] uppercase flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Horários de Pico (07h–22h)
            </span>
            {hourlyDistribution.peak.count > 0 && (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                Pico: {hourlyDistribution.peak.label}
              </span>
            )}
          </div>

          <div className="flex items-end gap-1 h-32 pt-2">
            {hourlyDistribution.hours.map((slot) => {
              const heightPct =
                slot.count === 0
                  ? 4
                  : Math.max(14, Math.round((slot.count / hourlyDistribution.maxCount) * 100));
              const isPeak =
                hourlyDistribution.peak.count > 0 && slot.hour === hourlyDistribution.peak.hour;
              return (
                <div
                  key={slot.hour}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${slot.label}: ${slot.count} reserva(s)`}
                >
                  <div className="text-[9px] font-mono text-[#64748b] mb-0.5 opacity-0 group-hover:opacity-100 transition">
                    {slot.count}
                  </div>
                  <div
                    className={`w-full rounded-t transition-all ${
                      slot.count === 0
                        ? 'bg-[#e2e8f0]'
                        : isPeak
                        ? 'bg-[#003366]'
                        : 'bg-[#60a5fa] group-hover:bg-[#003366]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[9px] font-mono text-[#64748b] mt-1">
                    {slot.hour % 2 === 1 ? slot.hour : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gráfico 3: Status & Taxa de Cancelamento */}
        <div className="lg:col-span-3 border border-[#e2e8f0] rounded p-3.5 bg-[#fcfdfe] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#003366] uppercase flex items-center gap-1.5">
              <PieChart className="w-3.5 h-3.5" />
              Efetivação
            </span>
            <span className="text-[10px] font-mono text-[#64748b]">
              {statusBreakdown.total} total
            </span>
          </div>

          {/* Barra segmentada */}
          <div className="my-2">
            <div className="w-full h-3.5 bg-[#e2e8f0] rounded-full overflow-hidden flex">
              {statusBreakdown.total > 0 && (
                <>
                  <div
                    className="bg-sky-600 h-full"
                    style={{
                      width: `${(statusBreakdown.active / statusBreakdown.total) * 100}%`,
                    }}
                    title={`Ativas: ${statusBreakdown.active}`}
                  />
                  <div
                    className="bg-emerald-600 h-full"
                    style={{
                      width: `${(statusBreakdown.completed / statusBreakdown.total) * 100}%`,
                    }}
                    title={`Concluídas: ${statusBreakdown.completed}`}
                  />
                  <div
                    className="bg-red-500 h-full"
                    style={{
                      width: `${(statusBreakdown.cancelled / statusBreakdown.total) * 100}%`,
                    }}
                    title={`Canceladas: ${statusBreakdown.cancelled}`}
                  />
                </>
              )}
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#334155]">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                Ativas / Agendadas
              </span>
              <span className="font-mono font-bold text-[#003366]">{statusBreakdown.active}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#334155]">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Concluídas
              </span>
              <span className="font-mono font-bold text-emerald-700">
                {statusBreakdown.completed}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#334155]">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                Canceladas
              </span>
              <span className="font-mono font-bold text-red-700">{statusBreakdown.cancelled}</span>
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-[#e2e8f0] flex items-center justify-between text-[11px]">
            <span className="text-[#64748b]">Taxa de cancelamento:</span>
            <span
              className={`font-mono font-bold ${
                statusBreakdown.cancelRate > 25 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {statusBreakdown.cancelRate}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
