import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ReservaFacilLogo } from '../components/ReservaFacilLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { KeyScanResponseDto, ReservationGetDto } from '../types/api';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';

function formatTimeRange(start?: string | null, end?: string | null) {
  if (!start) return '—';
  const s = new Date(start);
  const e = end ? new Date(end) : null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const startDate = `${pad(s.getDate())}/${pad(s.getMonth() + 1)}/${s.getFullYear()}`;
  const startStr = `${pad(s.getHours())}:${pad(s.getMinutes())}`;
  if (!e) {
    return `${startDate} ${startStr}`;
  }
  const endDate = `${pad(e.getDate())}/${pad(e.getMonth() + 1)}/${e.getFullYear()}`;
  const endStr = `${pad(e.getHours())}:${pad(e.getMinutes())}`;
  return `${startDate} ${startStr} até ${endDate} ${endStr}`;
}

function isWithinPickupWindow(resv: ReservationGetDto): boolean {
  const now = new Date();
  const start = resv.startTime ? new Date(resv.startTime) : now;
  const end = resv.endTime
    ? new Date(resv.endTime)
    : new Date(start.getTime() + 60 * 60 * 1000);
  const windowStart = new Date(start.getTime() - 30 * 60 * 1000);
  return now >= windowStart && now < end;
}

export const KeyCheckInPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, workspace } = useAuth();

  const [scanData, setScanData] = useState<KeyScanResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pinValues, setPinValues] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const isOperator =
    user?.role === 'PORTARIA' || user?.role === 'ADMIN' || user?.role === 'OWNER';

  const loadKeyInfo = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.keys.scan(id);
      setScanData(data);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível carregar os dados desta chave.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadKeyInfo();
  }, [loadKeyInfo]);

  const handlePickup = async (resv: ReservationGetDto) => {
    setSubmittingId(resv.id);
    setError(null);
    setFeedback(null);
    try {
      const pin = scanData?.requirePickupPin ? pinValues[resv.id] || '' : undefined;
      await api.reservations.confirmPickup(resv.id, pin);
      setFeedback(
        `Retirada da chave "${resv.keyCode}" confirmada com sucesso! Bom uso do ambiente ${resv.environmentName}.`
      );
      await loadKeyInfo();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível confirmar a retirada da chave.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleReturn = async (resv: ReservationGetDto) => {
    setSubmittingId(resv.id);
    setError(null);
    setFeedback(null);
    try {
      await api.reservations.confirmReturn(resv.id);
      setFeedback(
        `Devolução da chave "${resv.keyCode}" confirmada na portaria! Chave liberada.`
      );
      await loadKeyInfo();
    } catch (err: any) {
      setError(err?.message || 'Não foi possível confirmar a devolução da chave.');
    } finally {
      setSubmittingId(null);
    }
  };

  const goHome = () => {
    if (user?.role === 'PORTARIA') navigate('/portaria');
    else if (user?.role === 'COMMON') navigate('/portal');
    else navigate('/gestao');
  };

  const eligibleNowList = (scanData?.pendingPickupReservations || []).filter((r) =>
    isWithinPickupWindow(r)
  );
  const futureList = (scanData?.pendingPickupReservations || []).filter(
    (r) => !isWithinPickupWindow(r)
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#eef1f4] text-[#1f2933]">
      <header className="bg-[#003366] text-white border-b-2 border-[#002244] px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ReservaFacilLogo className="w-8 h-8" />
            <div>
              <span className="text-xs font-bold block leading-tight">RESERVA FÁCIL</span>
              <span className="text-[11px] text-[#b3c7dd] block leading-tight">
                {workspace?.name || user?.workspaceName || 'Check-in de Chave'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Painel</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-6 space-y-4">
        {loading ? (
          <div className="bg-white border border-[#b8c2cc] rounded-xl p-12 flex flex-col items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#003366]" />
            <span className="text-xs font-medium">Validando chave e reservas...</span>
          </div>
        ) : (
          <>
            {error && (
              <div className="flex items-start gap-2 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {feedback && (
              <div className="flex items-start gap-2 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{feedback}</span>
              </div>
            )}

            {scanData && (
              <div className="bg-white border border-[#b8c2cc] rounded-xl overflow-hidden shadow-sm">
                <div className="bg-[#002244] text-white p-5 text-center space-y-1.5">
                  <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center mx-auto">
                    <KeyRound className="w-6 h-6 text-amber-300" />
                  </div>
                  <p className="font-mono text-2xl font-extrabold tracking-wide">
                    {scanData.keyCode}
                  </p>
                  <p className="text-sm font-semibold text-[#cbd5e1]">
                    {scanData.environmentName}
                  </p>
                  <div className="pt-1 flex items-center justify-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        scanData.keyAvailable
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                          : 'bg-amber-500/25 text-amber-200 border border-amber-300/40'
                      }`}
                    >
                      {scanData.keyAvailable ? 'Chave na Portaria' : 'Chave em Uso'}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {scanData.activeCustodyReservation ? (
                    <div
                      className={`p-4 rounded-lg border space-y-3 ${
                        scanData.activeCustodyReservation.keyCustodyStatus === 'OVERDUE'
                          ? 'bg-rose-50 border-rose-300'
                          : 'bg-amber-50 border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase text-slate-800 inline-flex items-center gap-1.5">
                          {scanData.activeCustodyReservation.keyCustodyStatus === 'OVERDUE' ? (
                            <AlertTriangle className="w-4 h-4 text-rose-600" />
                          ) : (
                            <ShieldCheck className="w-4 h-4 text-amber-700" />
                          )}
                          {scanData.activeCustodyReservation.userId === user?.id
                            ? 'Esta chave está em sua posse'
                            : 'Chave retirada por usuário'}
                        </span>
                        {scanData.activeCustodyReservation.keyCustodyStatus === 'OVERDUE' && (
                          <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                            ATRASADA
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-700 space-y-0.5">
                        <p>
                          Responsável:{' '}
                          <strong>{scanData.activeCustodyReservation.userName}</strong>
                        </p>
                        <p>
                          Horário:{' '}
                          {formatTimeRange(
                            scanData.activeCustodyReservation.startTime,
                            scanData.activeCustodyReservation.endTime
                          )}
                        </p>
                      </div>

                      {isOperator ? (
                        <button
                          type="button"
                          disabled={submittingId === scanData.activeCustodyReservation.id}
                          onClick={() => handleReturn(scanData.activeCustodyReservation!)}
                          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Confirmar Devolução da Chave</span>
                        </button>
                      ) : (
                        <p className="text-xs text-slate-700 bg-white/80 border border-amber-200 rounded p-2.5">
                          Ao finalizar o uso da sala, entregue a chave fisicamente na portaria para que o operador confirme a devolução.
                        </p>
                      )}
                    </div>
                  ) : !scanData.keyAvailable && !isOperator ? (
                    <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-center space-y-1">
                      <AlertTriangle className="w-7 h-7 text-amber-600 mx-auto" />
                      <p className="text-sm font-bold text-amber-900">
                        Chave em uso por outro usuário
                      </p>
                      <p className="text-xs text-amber-800">
                        Esta chave ainda não foi devolvida à portaria.
                      </p>
                    </div>
                  ) : null}

                  {!scanData.activeCustodyReservation && scanData.keyAvailable && eligibleNowList.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {eligibleNowList.some((r) => r.userId === user?.id)
                            ? 'Reserva confirmada para você neste horário!'
                            : 'Reserva liberada para retirada agora'}
                        </span>
                      </div>

                      {eligibleNowList.map((resv) => {
                        const isOwn = resv.userId === user?.id;
                        return (
                        <div
                          key={resv.id}
                          className="p-4 rounded-lg border-2 border-[#003366] bg-[#f4f8fc] space-y-3"
                        >
                          <div className="text-xs space-y-1">
                            <p className="font-bold text-sm text-[#002244]">{resv.userName}</p>
                            <p className="text-slate-700">
                              {formatTimeRange(resv.startTime, resv.endTime)}
                            </p>
                            {resv.purpose && (
                              <p className="text-slate-500 italic">"{resv.purpose}"</p>
                            )}
                          </div>

                          {scanData.requirePickupPin && (
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                                <Lock className="w-3 h-3 text-[#003366]" />
                                <span>
                                  {isOwn
                                    ? 'Confirme seu PIN de 4 dígitos para retirar:'
                                    : 'Informe o PIN de 4 dígitos do usuário:'}
                                </span>
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={pinValues[resv.id] || ''}
                                onChange={(e) =>
                                  setPinValues((prev) => ({
                                    ...prev,
                                    [resv.id]: e.target.value.replace(/\D/g, ''),
                                  }))
                                }
                                placeholder="Ex: 4829"
                                className="w-full text-center text-xl tracking-[0.35em] font-mono font-bold px-3 py-2 border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                              />
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={
                              submittingId === resv.id ||
                              (scanData.requirePickupPin && (pinValues[resv.id] || '').length < 4)
                            }
                            onClick={() => handlePickup(resv)}
                            className="w-full py-3 rounded-lg bg-[#003366] hover:bg-[#002244] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                          >
                            {submittingId === resv.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <KeyRound className="w-4 h-4 text-amber-300" />
                            )}
                            <span>{isOwn ? 'Retirar Chave' : 'Entregar Chave'}</span>
                          </button>
                        </div>
                        );
                      })}
                    </div>
                  )}

                  {!scanData.activeCustodyReservation && futureList.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 uppercase">
                        <CalendarClock className="w-4 h-4 text-[#003366]" />
                        <span>Próximas reservas agendadas</span>
                      </div>
                      {futureList.map((resv) => (
                        <div
                          key={resv.id}
                          className="p-3 rounded-lg border border-[#d5dde5] bg-[#fafbfd] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="text-xs">
                            <p className="font-bold text-slate-800">{resv.userName}</p>
                            <p className="text-slate-600">
                              {formatTimeRange(resv.startTime, resv.endTime)}
                            </p>
                            {!isOperator && (
                              <p className="text-[11px] text-[#003366] mt-0.5">
                                A retirada libera automaticamente 30 min antes do início.
                              </p>
                            )}
                          </div>
                          {isOperator && scanData.keyAvailable && (
                            <button
                              type="button"
                              disabled={submittingId === resv.id}
                              onClick={() => handlePickup(resv)}
                              className="px-3 py-1.5 rounded bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold cursor-pointer"
                            >
                              Liberar Retirada
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {!scanData.activeCustodyReservation &&
                    scanData.keyAvailable &&
                    eligibleNowList.length === 0 &&
                    futureList.length === 0 && (
                      <div className="py-6 text-center space-y-2">
                        <CalendarClock className="w-9 h-9 text-slate-300 mx-auto" />
                        <p className="text-sm font-bold text-slate-800">
                          {isOperator
                            ? 'Nenhuma reserva pendente para esta chave'
                            : 'Você não possui reserva para esta chave neste horário'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {isOperator
                            ? 'A chave está disponível no quadro da portaria.'
                            : 'Para retirar a chave, primeiro realize a reserva do ambiente no painel.'}
                        </p>
                        <button
                          type="button"
                          onClick={goHome}
                          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold cursor-pointer"
                        >
                          <span>{isOperator ? 'Ir para o Balcão' : 'Fazer uma Reserva'}</span>
                        </button>
                      </div>
                    )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
