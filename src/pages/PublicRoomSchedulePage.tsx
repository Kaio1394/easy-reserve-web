import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReservaFacilLogo } from '../components/ReservaFacilLogo';
import { api } from '../services/api';
import type { PublicEnvironmentTodayDto } from '../types/api';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MonitorSpeaker,
  RefreshCw,
  User,
  Users,
} from 'lucide-react';

export const PublicRoomSchedulePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<PublicEnvironmentTodayDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.publicEnvironments.getTodaySchedule(id);
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar a agenda deste ambiente.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSchedule();
    const interval = setInterval(loadSchedule, 60000);
    return () => clearInterval(interval);
  }, [loadSchedule]);

  return (
    <div className="min-h-screen bg-[#eef1f4] flex flex-col">
      {/* Cabeçalho Mobile-First */}
      <header className="bg-[#003366] text-white border-b-2 border-[#002244]">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ReservaFacilLogo className="w-9 h-9" />
            <div>
              <span className="text-xs sm:text-sm font-bold block leading-tight">
                RESERVA FÁCIL
              </span>
              <span className="text-[11px] text-[#b3c7dd] block leading-tight">
                {data?.workspaceName || 'Agenda do Ambiente'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={loadSchedule}
            disabled={loading}
            className="inline-flex items-center gap-1.5 bg-[#002244] hover:bg-[#001830] text-white border border-white/15 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-5 space-y-4">
        {loading && !data ? (
          <div className="bg-white border border-[#b8c2cc] rounded-lg p-8 text-center text-xs text-[#64748b]">
            Carregando agenda de hoje...
          </div>
        ) : error ? (
          <div className="bg-red-50 border-l-4 border-red-700 p-4 rounded text-xs text-red-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Ambiente indisponível</strong>
              <span>{error}</span>
            </div>
          </div>
        ) : data ? (
          <>
            {/* Card Principal da Sala & Status Ao Vivo */}
            <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden shadow-xs">
              <div
                className={`px-5 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  data.occupiedNow ? 'bg-red-700' : 'bg-emerald-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {data.occupiedNow ? (
                    <Clock className="w-6 h-6 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 shrink-0" />
                  )}
                  <div>
                    <div className="text-base font-extrabold tracking-wide">
                      {data.currentStatusLabel}
                    </div>
                    <div className="text-xs text-white/90">
                      {data.nextStatusDetail}
                    </div>
                  </div>
                </div>
                <span className="self-start sm:self-center font-mono text-[11px] bg-black/20 px-2.5 py-1 rounded">
                  {data.date} • {data.currentTime}
                </span>
              </div>

              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h1 className="text-lg font-bold text-[#003366]">
                      {data.environmentName}
                    </h1>
                    {data.description && (
                      <p className="text-xs text-[#475569] mt-0.5">
                        {data.description}
                      </p>
                    )}
                  </div>
                  {data.capacity && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#003366] bg-[#eef4fb] border border-[#cbd5e1] px-2.5 py-1 rounded">
                      <Users className="w-3.5 h-3.5" />
                      {data.capacity} lugares
                    </span>
                  )}
                </div>

                {data.operationalResources.length > 0 && (
                  <div className="pt-2 border-t border-[#e2e8f0]">
                    <div className="text-[11px] font-bold text-[#003366] uppercase mb-1.5 flex items-center gap-1.5">
                      <MonitorSpeaker className="w-3.5 h-3.5" />
                      Recursos Disponíveis
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {data.operationalResources.map((res, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] px-2 py-0.5 rounded bg-[#f8fafc] border border-[#cbd5e1] text-[#334155]"
                        >
                          {res}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2">
                  <Link
                    to="/painel"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#003366] hover:bg-[#002244] text-white font-bold rounded text-xs uppercase tracking-wider transition"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>Reservar esta Sala</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Agenda / Reservas de Hoje */}
            <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden shadow-xs">
              <div className="bg-[#f8f9fa] px-4 py-2.5 border-b border-[#b8c2cc] flex items-center justify-between">
                <span className="text-xs font-bold text-[#003366] uppercase">
                  Reservas de Hoje ({data.date})
                </span>
                <span className="text-[11px] font-mono text-[#64748b]">
                  {data.todayReservations.length} agendamento(s)
                </span>
              </div>

              {data.todayReservations.length === 0 ? (
                <div className="p-8 text-center space-y-1.5">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-xs font-bold text-[#003366]">
                    Nenhuma reserva agendada para hoje
                  </p>
                  <p className="text-[11px] text-[#64748b]">
                    Este ambiente está livre durante todo o dia.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#e2e8f0]">
                  {data.todayReservations.map((slot, idx) => (
                    <div
                      key={idx}
                      className={`px-4 py-3 flex items-start justify-between gap-3 ${
                        slot.ongoingNow
                          ? 'bg-red-50/70 border-l-4 border-red-600'
                          : slot.finished
                          ? 'opacity-60 bg-[#f8fafc]'
                          : 'bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="font-mono text-xs font-bold text-[#003366] bg-[#eef4fb] border border-[#cbd5e1] rounded px-2 py-1 text-center shrink-0">
                          <div>{slot.startTime}</div>
                          <div className="text-[10px] text-[#64748b] font-normal">
                            às {slot.endTime}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#1e293b]">
                            {slot.purpose}
                          </div>
                          <div className="text-[11px] text-[#475569] flex items-center gap-1 mt-0.5">
                            <User className="w-3 h-3 text-[#64748b]" />
                            <span>{slot.responsibleName}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border shrink-0 ${
                          slot.ongoingNow
                            ? 'bg-red-100 text-red-800 border-red-300'
                            : slot.finished
                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                            : 'bg-sky-50 text-sky-800 border-sky-300'
                        }`}
                      >
                        {slot.ongoingNow
                          ? 'EM USO'
                          : slot.finished
                          ? 'ENCERRADA'
                          : 'AGENDADA'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </main>

      <footer className="py-3 px-4 text-center text-[11px] text-[#64748b]">
        RESERVA FÁCIL — Consulta de Agenda em Tempo Real
      </footer>
    </div>
  );
};
