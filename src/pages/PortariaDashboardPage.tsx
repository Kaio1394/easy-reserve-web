import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import { BugReportModal } from '../components/BugReportModal';
import { KeyQrModal } from '../components/KeyQrModal';
import { ReservaFacilLogo } from '../components/ReservaFacilLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { APP_VERSION } from '../version';
import type {
  EnvironmentGetDto,
  KeyGetDto,
  KeyScanResponseDto,
  ReservationGetDto,
} from '../types/api';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bug,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';

type DeskTab = 'overdue' | 'pending' | 'picked_up' | 'keys';

function formatTimeRange(start?: string | null, end?: string | null) {
  if (!start) return '—';
  const s = new Date(start);
  const e = end ? new Date(end) : null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const startDate = `${pad(s.getDate())}/${pad(s.getMonth() + 1)}`;
  const startStr = `${pad(s.getHours())}:${pad(s.getMinutes())}`;
  if (!e) {
    return `${startDate} ${startStr}`;
  }
  const endDate = `${pad(e.getDate())}/${pad(e.getMonth() + 1)}`;
  const endStr = `${pad(e.getHours())}:${pad(e.getMinutes())}`;
  return `${startDate} ${startStr} até ${endDate} ${endStr}`;
}

export const PortariaDashboardPage: React.FC = () => {
  const { user, workspace, logout, refreshWorkspace } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<DeskTab>('pending');
  const [environments, setEnvironments] = useState<EnvironmentGetDto[]>([]);
  const [keys, setKeys] = useState<KeyGetDto[]>([]);
  const [reservations, setReservations] = useState<ReservationGetDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [bugModalOpen, setBugModalOpen] = useState(false);

  // Busca manual / Leitor USB
  const [scanInput, setScanInput] = useState('');
  const [scannedKeyData, setScannedKeyData] = useState<KeyScanResponseDto | null>(null);
  const [qrTagKey, setQrTagKey] = useState<KeyGetDto | null>(null);

  // Modal de PIN / Confirmação de Retirada
  const [pickupTarget, setPickupTarget] = useState<ReservationGetDto | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Scanner de Câmera (jsQR)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const isReceptionMode = workspace?.keyControlMode === 'RECEPTION';
  const requirePin = Boolean(workspace?.requirePickupPin);
  const canReturnToManagement = user?.role === 'ADMIN' || user?.role === 'OWNER';

  const loadData = useCallback(
    async (isInitial = false) => {
      if (isInitial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);
      try {
        await refreshWorkspace();
        const [envList, keyList, resvList] = await Promise.all([
          api.environments.findAll(),
          api.keys.findAll(),
          api.reservations.findAll(),
        ]);
        setEnvironments(envList);
        setKeys(keyList);
        setReservations(resvList);
      } catch (err: any) {
        setError(err?.message || 'Erro ao carregar dados do balcão da portaria.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshWorkspace]
  );

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 5000);
  };

  const getEnvName = (envId: string) =>
    environments.find((e) => e.id === envId)?.name || 'Ambiente';

  const handleScanPayload = useCallback(
    async (raw: string) => {
      const cleaned = raw.trim();
      if (!cleaned) return;
      setError(null);

      // Aceita URL ".../chave/<uuid>", "RESERVA_FACIL_KEY:<uuid>", UUID puro ou código da chave (ex.: CH-101)
      let targetKeyId: string | null = null;
      const urlMatch = cleaned.match(/\/chave\/([0-9a-f-]{36})/i);
      if (urlMatch) {
        targetKeyId = urlMatch[1];
      } else if (cleaned.startsWith('RESERVA_FACIL_KEY:')) {
        targetKeyId = cleaned.replace('RESERVA_FACIL_KEY:', '').trim();
      } else {
        const matched = keys.find(
          (k) =>
            k.id.toLowerCase() === cleaned.toLowerCase() ||
            k.code.trim().toLowerCase() === cleaned.toLowerCase()
        );
        if (matched) {
          targetKeyId = matched.id;
        } else if (/^[0-9a-f-]{36}$/i.test(cleaned)) {
          targetKeyId = cleaned;
        }
      }

      if (!targetKeyId) {
        setError(`Chave "${cleaned}" não encontrada nesta unidade.`);
        return;
      }

      try {
        const result = await api.keys.scan(targetKeyId);
        setScannedKeyData(result);
        setScanInput('');
        stopCamera();
      } catch (err: any) {
        setError(err?.message || 'Não foi possível consultar o QR Code da chave.');
      }
    },
    [keys, stopCamera]
  );

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Este navegador não suporta acesso à câmera. Use o campo de código ou leitor USB.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);

      setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        video.play().catch(() => {});

        const tick = () => {
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (!v || !canvas || !streamRef.current) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const qr = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (qr?.data) {
                handleScanPayload(qr.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 100);
    } catch {
      setCameraError('Permissão de câmera negada ou nenhuma câmera disponível.');
    }
  };

  const openPickupAction = (resv: ReservationGetDto) => {
    if (requirePin) {
      setPickupTarget(resv);
      setPinInput('');
    } else {
      executeConfirmPickup(resv, undefined);
    }
  };

  const executeConfirmPickup = async (resv: ReservationGetDto, pin?: string) => {
    setActionLoadingId(resv.id);
    setError(null);
    try {
      await api.reservations.confirmPickup(resv.id, pin);
      setPickupTarget(null);
      setPinInput('');
      setScannedKeyData(null);
      showNotice(`Entrega da chave "${resv.keyCode}" para ${resv.userName} confirmada!`);
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Erro ao confirmar entrega da chave.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const executeConfirmReturn = async (resv: ReservationGetDto) => {
    setActionLoadingId(resv.id);
    setError(null);
    try {
      await api.reservations.confirmReturn(resv.id);
      setScannedKeyData(null);
      showNotice(`Devolução da chave "${resv.keyCode}" conferida! Chave disponível na portaria.`);
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Erro ao confirmar devolução da chave.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const activeReservations = useMemo(
    () => reservations.filter((r) => r.status === 'ACTIVE' && r.active !== false),
    [reservations]
  );

  const overdueList = useMemo(
    () => activeReservations.filter((r) => r.keyCustodyStatus === 'OVERDUE'),
    [activeReservations]
  );

  const pickedUpList = useMemo(
    () =>
      activeReservations.filter(
        (r) => r.keyCustodyStatus === 'PICKED_UP' || r.keyCustodyStatus === 'OVERDUE'
      ),
    [activeReservations]
  );

  const pendingList = useMemo(
    () =>
      activeReservations
        .filter(
          (r) =>
            r.keyCustodyStatus === 'PENDING_PICKUP' || r.keyCustodyStatus === 'AUTOMATIC'
        )
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
    [activeReservations]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#eef1f4] text-[#1f2933]">
      {/* Header */}
      <header className="bg-[#003366] text-white border-b-2 border-[#002244] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ReservaFacilLogo className="w-9 h-9 drop-shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">RESERVA FÁCIL</span>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-teal-400/20 text-teal-200 border border-teal-300/40">
                  Balcão da Portaria
                </span>
              </div>
              <p className="text-[11px] text-[#b3c7dd] leading-tight mt-0.5">
                {workspace?.name || user?.workspaceName || 'Unidade'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canReturnToManagement && (
              <button
                type="button"
                onClick={() => navigate('/gestao')}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Voltar à Gestão</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => loadData(false)}
              disabled={loading || refreshing}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading || refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Atualizar</span>
            </button>

            <button
              type="button"
              onClick={() => setBugModalOpen(true)}
              className="flex items-center gap-1.5 bg-white/10 hover:bg-amber-500/25 text-amber-100 border border-amber-300/30 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
            >
              <Bug className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden lg:inline">Reportar Bug</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 bg-[#002244] hover:bg-red-900/80 text-white border border-white/15 px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-5">
        {/* Banner da Política de Chaves da Unidade */}
        <div className="bg-white border border-[#b8c2cc] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-[#003366]" />
            <span className="font-bold text-[#003366]">Política da Unidade:</span>
            <span
              className={`px-2 py-0.5 rounded border font-bold text-[11px] ${
                isReceptionMode
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {isReceptionMode ? 'Modo Portaria (Validação Física)' : 'Modo Automático'}
            </span>
            <span
              className={`px-2 py-0.5 rounded border font-bold text-[11px] inline-flex items-center gap-1 ${
                requirePin
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {requirePin ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              PIN na Retirada: {requirePin ? 'ATIVADO' : 'DESATIVADO'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Operador: <strong>{user?.name || user?.username}</strong>
          </span>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3.5 rounded bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="flex items-center gap-2 p-3.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Leitor Rápido de QR Code da Chave */}
        <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden shadow-2xs">
          <div className="bg-[#003366] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Leitura Rápida de Chave (QR Code / Código)
              </span>
            </div>
            <button
              type="button"
              onClick={cameraOpen ? stopCamera : startCamera}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold transition cursor-pointer ${
                cameraOpen
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-amber-400 hover:bg-amber-300 text-[#002244]'
              }`}
            >
              {cameraOpen ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
              <span>{cameraOpen ? 'Fechar Câmera' : 'Ler QR Code com Câmera'}</span>
            </button>
          </div>

          <div className="p-4 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScanPayload(scanInput);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Aponte o leitor USB de QR Code ou digite o código da chave (ex: CH-101) e pressione Enter..."
                  className="w-full pl-9 pr-3 py-2.5 text-xs border border-[#b8c2cc] rounded focus:outline-none focus:ring-2 focus:ring-[#003366]/25 focus:border-[#003366]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold rounded transition cursor-pointer"
              >
                Consultar Chave
              </button>
            </form>

            {cameraError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded p-2.5">
                {cameraError}
              </p>
            )}

            {cameraOpen && (
              <div className="relative max-w-md mx-auto rounded-lg overflow-hidden border-2 border-[#003366] bg-black">
                <video ref={videoRef} className="w-full h-64 object-cover" muted />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-44 h-44 border-2 border-amber-400 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                </div>
                <p className="text-center text-[11px] text-white bg-black/70 py-1.5">
                  Aponte o QR Code da etiqueta do chaveiro para o centro
                </p>
              </div>
            )}
          </div>
        </div>

        {/* KPIs da Portaria */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('overdue')}
            className={`text-left p-4 rounded-lg border transition cursor-pointer ${
              overdueList.length > 0
                ? 'bg-rose-50 border-rose-300'
                : 'bg-white border-[#b8c2cc]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-rose-700">Chaves Atrasadas</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-extrabold text-rose-800 mt-1.5">{overdueList.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className="text-left p-4 rounded-lg border bg-white border-[#b8c2cc] hover:border-[#003366] transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-500">Aguardando Retirada</span>
              <Clock className="w-4 h-4 text-[#003366]" />
            </div>
            <p className="text-2xl font-extrabold text-[#002244] mt-1.5">{pendingList.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('picked_up')}
            className="text-left p-4 rounded-lg border bg-white border-[#b8c2cc] hover:border-[#003366] transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-500">Chaves Em Posse</span>
              <KeyRound className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-extrabold text-amber-700 mt-1.5">{pickedUpList.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('keys')}
            className="text-left p-4 rounded-lg border bg-white border-[#b8c2cc] hover:border-[#003366] transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-500">Total de Chaves</span>
              <QrCode className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1.5">
              {keys.filter((k) => k.available).length}
              <span className="text-xs font-semibold text-slate-400"> / {keys.length} livres</span>
            </p>
          </button>
        </div>

        {/* Abas do Balcão */}
        <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
          <div className="bg-[#f8f9fa] border-b border-[#d5dde5] px-3 flex overflow-x-auto gap-1">
            {[
              { id: 'overdue' as DeskTab, label: `Atrasadas (${overdueList.length})` },
              { id: 'pending' as DeskTab, label: `Aguardando Retirada (${pendingList.length})` },
              { id: 'picked_up' as DeskTab, label: `Em Posse de Usuários (${pickedUpList.length})` },
              { id: 'keys' as DeskTab, label: `Quadro de Chaves (${keys.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition cursor-pointer ${
                  activeTab === t.id
                    ? 'border-[#003366] text-[#003366] bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-4">
            {loading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#003366]" />
                <span>Carregando balcão da portaria...</span>
              </div>
            ) : activeTab === 'keys' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#f1f5f9] border-b border-[#d5dde5]">
                      <th className="py-2.5 px-3 font-bold">Chave</th>
                      <th className="py-2.5 px-3 font-bold">Ambiente</th>
                      <th className="py-2.5 px-3 font-bold">Situação Física</th>
                      <th className="py-2.5 px-3 font-bold text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {keys.map((k) => (
                      <tr key={k.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#003366]">{k.code}</td>
                        <td className="py-2.5 px-3 font-semibold">{getEnvName(k.environmentId)}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded border font-bold text-[11px] ${
                              k.available
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {k.available ? 'NA PORTARIA (DISPONÍVEL)' : 'COM USUÁRIO (EM USO)'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleScanPayload(k.id)}
                            className="px-2.5 py-1 rounded bg-[#003366] hover:bg-[#002244] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Abrir Balcão
                          </button>
                          <button
                            type="button"
                            onClick={() => setQrTagKey(k)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#b8c2cc] text-[#003366] hover:bg-slate-50 text-[11px] font-bold cursor-pointer"
                          >
                            <QrCode className="w-3 h-3" />
                            <span>Etiqueta QR</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              (() => {
                const list =
                  activeTab === 'overdue'
                    ? overdueList
                    : activeTab === 'pending'
                    ? pendingList
                    : pickedUpList;

                if (list.length === 0) {
                  return (
                    <div className="py-10 text-center text-xs text-slate-500">
                      Nenhuma reserva nesta categoria no momento.
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {list.map((r) => {
                      const isOverdue = r.keyCustodyStatus === 'OVERDUE';
                      const isPickedUp = r.keyCustodyStatus === 'PICKED_UP' || isOverdue;

                      return (
                        <div
                          key={r.id}
                          className={`p-3.5 rounded-lg border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                            isOverdue
                              ? 'bg-rose-50/70 border-rose-300'
                              : 'bg-[#fafbfd] border-[#d5dde5]'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-extrabold text-xs px-2 py-0.5 rounded bg-[#003366] text-white">
                                {r.keyCode}
                              </span>
                              <span className="font-bold text-sm text-slate-900">
                                {r.environmentName}
                              </span>
                              {isReceptionMode &&
                                requirePin &&
                                canReturnToManagement &&
                                !isPickedUp &&
                                r.pickupPin && (
                                  <span
                                    title="PIN de retirada visível apenas para Proprietário/Admin"
                                    className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono text-[11px] font-bold"
                                  >
                                    PIN: {r.pickupPin}
                                  </span>
                                )}
                              {isOverdue && (
                                <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase">
                                  DEVOLUÇÃO ATRASADA
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-700">
                              Responsável: <strong>{r.userName}</strong> • {formatTimeRange(r.startTime, r.endTime)}
                            </p>
                            {r.purpose && (
                              <p className="text-[11px] text-slate-500">Finalidade: {r.purpose}</p>
                            )}
                            {r.pickedUpByName && (
                              <p className="text-[11px] text-slate-500">
                                Entregue por <strong>{r.pickedUpByName}</strong>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isPickedUp ? (
                              <button
                                type="button"
                                disabled={actionLoadingId === r.id}
                                onClick={() => executeConfirmReturn(r)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Confirmar Devolução</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={actionLoadingId === r.id}
                                onClick={() => openPickupAction(r)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>{requirePin ? 'Entregar Chave (PIN)' : 'Entregar Chave'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      </main>

      {/* Modal: Resultado do Scan de QR Code da Chave */}
      {scannedKeyData && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setScannedKeyData(null)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-lg border border-[#b8c2cc] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#003366] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">
                  Chave {scannedKeyData.keyCode} — {scannedKeyData.environmentName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScannedKeyData(null)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {scannedKeyData.activeCustodyReservation ? (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-amber-900">
                      Chave em Posse de Usuário
                    </span>
                    {scannedKeyData.activeCustodyReservation.keyCustodyStatus === 'OVERDUE' && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                        ATRASADA
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-800">
                    Responsável: <strong>{scannedKeyData.activeCustodyReservation.userName}</strong>
                    <br />
                    Horário:{' '}
                    {formatTimeRange(
                      scannedKeyData.activeCustodyReservation.startTime,
                      scannedKeyData.activeCustodyReservation.endTime
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={actionLoadingId === scannedKeyData.activeCustodyReservation.id}
                    onClick={() => executeConfirmReturn(scannedKeyData.activeCustodyReservation!)}
                    className="w-full py-2.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Confirmar Devolução na Portaria</span>
                  </button>
                </div>
              ) : scannedKeyData.pendingPickupReservations.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#003366]">
                    Reservas aguardando retirada para esta chave:
                  </p>
                  {scannedKeyData.pendingPickupReservations.map((resv) => (
                    <div
                      key={resv.id}
                      className="p-3.5 rounded-lg border border-[#d5dde5] bg-[#fafbfd] flex items-center justify-between gap-3"
                    >
                      <div className="text-xs">
                        <p className="font-bold text-slate-800">{resv.userName}</p>
                        <p className="text-slate-600">
                          {formatTimeRange(resv.startTime, resv.endTime)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPickupAction(resv)}
                        className="px-3.5 py-2 rounded bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold cursor-pointer"
                      >
                        {scannedKeyData.requirePickupPin ? 'Entregar (PIN)' : 'Entregar Chave'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center space-y-1">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">
                    Chave livre na portaria
                  </p>
                  <p className="text-xs text-slate-500">
                    Não há retiradas pendentes nem devoluções em aberto para esta chave no momento.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Solicitação de PIN de 4 dígitos */}
      {pickupTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setPickupTarget(null)}
        >
          <div
            className="bg-white w-full max-w-sm rounded-lg border border-[#b8c2cc] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#003366] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">Validar PIN de Retirada</h3>
              </div>
              <button
                type="button"
                onClick={() => setPickupTarget(null)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeConfirmPickup(pickupTarget, pinInput);
              }}
              className="p-5 space-y-4"
            >
              <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-3">
                <p>
                  Chave: <strong className="font-mono">{pickupTarget.keyCode}</strong> ({pickupTarget.environmentName})
                </p>
                <p>
                  Responsável: <strong>{pickupTarget.userName}</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  PIN de 4 dígitos informado pelo usuário *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Ex: 4829"
                  className="w-full text-center text-2xl tracking-[0.4em] font-mono font-bold px-3 py-2.5 border border-[#b8c2cc] rounded focus:outline-none focus:border-[#003366]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPickupTarget(null)}
                  className="px-3.5 py-2 rounded border border-[#b8c2cc] text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoadingId === pickupTarget.id || pinInput.length < 4}
                  className="px-4 py-2 rounded bg-[#003366] hover:bg-[#002244] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  Confirmar Entrega
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <KeyQrModal
        keyItem={qrTagKey}
        environmentName={qrTagKey ? getEnvName(qrTagKey.environmentId) : ''}
        workspaceName={workspace?.name || user?.workspaceName || 'Unidade'}
        onClose={() => setQrTagKey(null)}
      />

      <BugReportModal open={bugModalOpen} onClose={() => setBugModalOpen(false)} />

      <footer className="bg-white border-t border-[#b8c2cc] py-3 px-4 text-xs text-[#6c757d]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span>RESERVA FÁCIL — Balcão de Chaves & Portaria</span>
          <span className="font-mono text-[11px] text-[#003366] font-semibold">
            v{APP_VERSION.version} (build #{APP_VERSION.buildNumber})
          </span>
        </div>
      </footer>
    </div>
  );
};
