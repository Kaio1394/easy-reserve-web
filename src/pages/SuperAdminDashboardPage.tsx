import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ReservaFacilLogo } from '../components/ReservaFacilLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { APP_VERSION } from '../version';
import type {
  AdminOverviewDto,
  AdminPendingApprovalDto,
  BugReportGetDto,
  BugReportStatus,
  UserGetDto,
} from '../types/api';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bug,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Mail,
  MonitorSpeaker,
  Power,
  RefreshCw,
  Save,
  Search,
  Shield,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';

type AdminTab = 'overview' | 'approvals' | 'workspaces' | 'users' | 'bugs';

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('pt-BR');
}

function formatDateTime(iso?: string | null) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function roleLabel(role: string) {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'OWNER':
      return 'Proprietário';
    case 'ADMIN':
      return 'Administrador';
    case 'PORTARIA':
      return 'Portaria';
    default:
      return 'Usuário';
  }
}

function roleBadgeStyle(role: string) {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'OWNER':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'ADMIN':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'PORTARIA':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function severityStyle(severity: string) {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL':
      return { label: 'Crítica', cls: 'bg-red-100 text-red-800 border-red-300' };
    case 'HIGH':
      return { label: 'Alta', cls: 'bg-orange-100 text-orange-800 border-orange-300' };
    case 'LOW':
      return { label: 'Baixa', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    default:
      return { label: 'Média', cls: 'bg-amber-100 text-amber-800 border-amber-300' };
  }
}

function categoryLabel(category: string) {
  switch (category?.toUpperCase()) {
    case 'BUG':
      return 'Bug Funcional';
    case 'UI':
      return 'Visual / Layout';
    case 'PERFORMANCE':
      return 'Desempenho';
    case 'SUGGESTION':
      return 'Sugestão';
    default:
      return 'Outro';
  }
}

function bugStatusStyle(status: string) {
  switch (status?.toUpperCase()) {
    case 'RESOLVED':
      return { label: 'Resolvido', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'IN_PROGRESS':
      return { label: 'Em Análise', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    default:
      return { label: 'Aberto', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
}

export const SuperAdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewDto | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<AdminPendingApprovalDto[]>([]);
  const [allUsers, setAllUsers] = useState<UserGetDto[]>([]);
  const [bugs, setBugs] = useState<BugReportGetDto[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [processingApprovalId, setProcessingApprovalId] = useState<string | null>(null);

  // Filtros - Workspaces
  const [wsSearch, setWsSearch] = useState('');
  const [wsStatusFilter, setWsStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [updatingWsId, setUpdatingWsId] = useState<string | null>(null);

  // Filtros - Usuários
  const [userSearch, setUserSearch] = useState('');
  const [userWsFilter, setUserWsFilter] = useState<string>('ALL');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // Filtros & Edição - Bugs
  const [bugStatusFilter, setBugStatusFilter] = useState<string>('ALL');
  const [bugSeverityFilter, setBugSeverityFilter] = useState<string>('ALL');
  const [bugDrafts, setBugDrafts] = useState<
    Record<string, { status: BugReportStatus; adminNotes: string }>
  >({});
  const [savingBugId, setSavingBugId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, usr, bgs, pend] = await Promise.all([
        api.admin.getOverview(),
        api.admin.getAllUsers(),
        api.admin.getBugReports(),
        api.admin.getPendingApprovals(),
      ]);
      setOverview(ov);
      setAllUsers(usr);
      setBugs(bgs);
      setPendingApprovals(pend);
      const drafts: Record<string, { status: BugReportStatus; adminNotes: string }> = {};
      for (const b of bgs) {
        drafts[b.id] = {
          status: (b.status?.toUpperCase() as BugReportStatus) || 'OPEN',
          adminNotes: b.adminNotes || '',
        };
      }
      setBugDrafts(drafts);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar métricas globais da plataforma.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleToggleWorkspace = async (workspaceId: string, currentActive: boolean, name: string) => {
    const nextActive = !currentActive;
    const confirmed = window.confirm(
      nextActive
        ? `Deseja reativar o workspace "${name}"? Todos os usuários ativos voltarão a ter acesso.`
        : `Deseja suspender o workspace "${name}"? Os usuários vinculados não conseguirão fazer login até a reativação.`
    );
    if (!confirmed) return;

    setUpdatingWsId(workspaceId);
    setError(null);
    try {
      await api.admin.updateWorkspaceStatus(workspaceId, nextActive);
      showNotice(
        nextActive
          ? `Workspace "${name}" reativado com sucesso.`
          : `Workspace "${name}" suspenso com sucesso.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Erro ao atualizar status do workspace.');
    } finally {
      setUpdatingWsId(null);
    }
  };

  const handleUpdateWorkspaceKeySettings = async (
    workspaceId: string,
    workspaceName: string,
    nextMode: 'AUTOMATIC' | 'RECEPTION',
    nextPin: boolean
  ) => {
    setUpdatingWsId(workspaceId);
    setError(null);
    try {
      await api.admin.updateWorkspaceKeySettings(workspaceId, {
        keyControlMode: nextMode,
        requirePickupPin: nextPin,
      });
      showNotice(
        `Configuração de chaves de "${workspaceName}" atualizada: ${
          nextMode === 'RECEPTION' ? 'Modo Portaria (QR)' : 'Modo Automático'
        } • PIN ${nextPin ? 'LIGADO' : 'DESLIGADO'}.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Erro ao atualizar configuração de chaves do workspace.');
    } finally {
      setUpdatingWsId(null);
    }
  };

  const handleToggleUser = async (u: UserGetDto) => {
    const nextActive = !u.active;
    const confirmed = window.confirm(
      nextActive
        ? `Reativar o acesso do usuário "${u.name}" (${u.email})?`
        : `Desativar o acesso do usuário "${u.name}" (${u.email})?`
    );
    if (!confirmed) return;

    setUpdatingUserId(u.id);
    setError(null);
    try {
      await api.admin.updateUserStatus(u.id, nextActive);
      showNotice(
        nextActive
          ? `Usuário "${u.name}" reativado com sucesso.`
          : `Usuário "${u.name}" desativado com sucesso.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Erro ao atualizar status do usuário.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleApproveRegistration = async (item: AdminPendingApprovalDto) => {
    const confirmed = window.confirm(
      `Aprovar o cadastro de "${item.userName}" (@${item.username}) e liberar o acesso da unidade "${item.workspaceName}"?`
    );
    if (!confirmed) return;

    setProcessingApprovalId(item.userId);
    setError(null);
    try {
      await api.admin.approveUserRegistration(item.userId);
      showNotice(
        `Cadastro de "${item.userName}" (${item.workspaceName}) aprovado! O acesso já está liberado e o usuário foi notificado por e-mail.`
      );
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Erro ao aprovar o cadastro.');
    } finally {
      setProcessingApprovalId(null);
    }
  };

  const handleRejectRegistration = async (item: AdminPendingApprovalDto) => {
    const confirmed = window.confirm(
      `Recusar a solicitação de cadastro de "${item.userName}" (${item.workspaceName})? A conta continuará bloqueada.`
    );
    if (!confirmed) return;

    setProcessingApprovalId(item.userId);
    setError(null);
    try {
      await api.admin.rejectUserRegistration(item.userId);
      showNotice(`Solicitação de "${item.userName}" (${item.workspaceName}) marcada como recusada.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Erro ao recusar o cadastro.');
    } finally {
      setProcessingApprovalId(null);
    }
  };

  const handleSaveBug = async (bug: BugReportGetDto) => {
    const draft = bugDrafts[bug.id];
    if (!draft) return;

    setSavingBugId(bug.id);
    setError(null);
    try {
      await api.admin.updateBugReport(bug.id, {
        status: draft.status,
        adminNotes: draft.adminNotes,
      });
      showNotice(`Atendimento do reporte "${bug.title}" atualizado.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Erro ao atualizar reporte de bug.');
    } finally {
      setSavingBugId(null);
    }
  };

  const filteredWorkspaces = useMemo(() => {
    const list = overview?.workspaces || [];
    return list.filter((w) => {
      if (wsStatusFilter === 'ACTIVE' && !w.active) return false;
      if (wsStatusFilter === 'INACTIVE' && w.active) return false;
      if (wsSearch.trim()) {
        const q = wsSearch.trim().toLowerCase();
        return (
          w.name.toLowerCase().includes(q) ||
          w.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [overview, wsSearch, wsStatusFilter]);

  const workspaceOptionsForUserFilter = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of allUsers) {
      if (u.workspaceId) {
        map.set(u.workspaceId, u.workspaceName || u.workspaceSlug || u.workspaceId);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [allUsers]);

  const filteredUsers = useMemo(() => {
    return allUsers.filter((u) => {
      if (userWsFilter !== 'ALL' && u.workspaceId !== userWsFilter) return false;
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.workspaceName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allUsers, userWsFilter, userRoleFilter, userSearch]);

  const filteredBugs = useMemo(() => {
    return bugs.filter((b) => {
      if (bugStatusFilter !== 'ALL' && b.status?.toUpperCase() !== bugStatusFilter) return false;
      if (bugSeverityFilter !== 'ALL' && b.severity?.toUpperCase() !== bugSeverityFilter)
        return false;
      return true;
    });
  }, [bugs, bugStatusFilter, bugSeverityFilter]);

  const maxReservationsByWs = useMemo(() => {
    if (!overview?.workspaces?.length) return 1;
    return Math.max(1, ...overview.workspaces.map((w) => w.totalReservations));
  }, [overview]);

  const openAndInProgressBugs =
    (overview?.openBugReports || 0) + (overview?.inProgressBugReports || 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#eef1f4] text-[#1f2933]">
      {/* Barra Superior Executiva */}
      <header className="bg-[#002244] text-white border-b-2 border-[#00152b] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ReservaFacilLogo className="w-9 h-9 drop-shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">RESERVA FÁCIL</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/40">
                  Administração Global
                </span>
              </div>
              <p className="text-[11px] text-[#9eb9d4] leading-tight mt-0.5">
                Painel Executivo Multi-Workspace • LKSystem
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              title="Atualizar métricas"
              className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <div className="hidden md:flex flex-col items-end text-right">
              <div className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-xs font-bold">{user?.name || user?.username}</span>
              </div>
              <span className="text-[11px] text-[#9eb9d4]">{user?.email}</span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 bg-[#00152b] hover:bg-red-900/80 text-white border border-white/15 px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navegação por Abas */}
      <div className="bg-white border-b border-[#c5cfd9]">
        <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1">
          {[
            {
              id: 'overview' as AdminTab,
              label: 'Visão Geral & Métricas',
              icon: <BarChart3 className="w-4 h-4" />,
            },
            {
              id: 'approvals' as AdminTab,
              label: 'Aprovações de Acesso',
              icon: <UserCheck className="w-4 h-4" />,
              badge: pendingApprovals.length,
            },
            {
              id: 'workspaces' as AdminTab,
              label: `Workspaces (${overview?.totalWorkspaces ?? 0})`,
              icon: <Building2 className="w-4 h-4" />,
            },
            {
              id: 'users' as AdminTab,
              label: `Usuários Globais (${allUsers.length})`,
              icon: <Users className="w-4 h-4" />,
            },
            {
              id: 'bugs' as AdminTab,
              label: 'Central de Bugs',
              icon: <Bug className="w-4 h-4" />,
              badge: openAndInProgressBugs,
            },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'border-[#003366] text-[#003366] bg-[#f4f8fc]'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-600 text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-5">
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

        {loading && !overview ? (
          <div className="bg-white border border-[#b8c2cc] rounded-lg p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#003366]" />
            <span className="text-xs font-medium">Carregando indicadores globais da plataforma...</span>
          </div>
        ) : (
          <>
            {/* ABA 1: VISÃO GERAL & MÉTRICAS */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-5">
                {pendingApprovals.length > 0 && (
                  <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-amber-950">
                          {pendingApprovals.length} cadastro(s) aguardando aprovação para liberar o acesso
                        </p>
                        <p className="text-[11px] text-amber-800 mt-0.5">
                          Novos usuários/unidades permanecem bloqueados até a validação na aba de Aprovações de Acesso.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('approvals')}
                      className="px-3.5 py-2 rounded bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold whitespace-nowrap transition cursor-pointer"
                    >
                      Analisar Solicitações ({pendingApprovals.length})
                    </button>
                  </div>
                )}

                {/* Cards Principais de KPI */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Workspaces Clientes
                      </span>
                      <div className="w-8 h-8 rounded-md bg-blue-50 text-[#003366] flex items-center justify-center">
                        <Building2 className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-2xl font-extrabold text-[#002244] mt-2">
                      {overview.totalWorkspaces}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      <span className="text-emerald-700 font-semibold">
                        {overview.activeWorkspaces} ativos
                      </span>
                      {overview.inactiveWorkspaces > 0 && (
                        <> • <span className="text-rose-600 font-semibold">{overview.inactiveWorkspaces} suspensos</span></>
                      )}
                    </p>
                  </div>

                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Usuários Cadastrados
                      </span>
                      <div className="w-8 h-8 rounded-md bg-indigo-50 text-indigo-700 flex items-center justify-center">
                        <Users className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-2xl font-extrabold text-[#002244] mt-2">
                      {overview.totalUsers}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      <span className="text-emerald-700 font-semibold">
                        {overview.activeUsers} ativos
                      </span>{' '}
                      • {overview.ownersCount} proprietários
                    </p>
                  </div>

                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-4 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Reservas na Plataforma
                      </span>
                      <div className="w-8 h-8 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <CalendarCheck className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-2xl font-extrabold text-[#002244] mt-2">
                      {overview.totalReservations}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      <span className="text-[#003366] font-semibold">
                        {overview.activeReservations} em andamento
                      </span>{' '}
                      • +{overview.reservationsLast7Days} nos últimos 7d
                    </p>
                  </div>

                  <div
                    onClick={() => setActiveTab('bugs')}
                    className="bg-white border border-[#b8c2cc] hover:border-[#003366] rounded-lg p-4 shadow-2xs transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Reportes & Suporte
                      </span>
                      <div className="w-8 h-8 rounded-md bg-rose-50 text-rose-700 flex items-center justify-center">
                        <Bug className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-2xl font-extrabold text-[#002244] mt-2">
                      {overview.openBugReports}
                      <span className="text-xs font-semibold text-slate-500 ml-1.5">abertos</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {overview.inProgressBugReports} em análise • {overview.resolvedBugReports} resolvidos
                    </p>
                  </div>
                </div>

                {/* Segunda Linha: Infraestrutura Global */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#eef4fb] text-[#003366] flex items-center justify-center">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-[#002244] leading-none">
                        {overview.totalEnvironments}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">Ambientes / Salas ativas</p>
                    </div>
                  </div>

                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-[#002244] leading-none">
                        {overview.totalKeys}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">Chaves gerenciadas</p>
                    </div>
                  </div>

                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                      <MonitorSpeaker className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-lg font-extrabold text-[#002244] leading-none">
                        {overview.totalResources}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">Recursos & Equipamentos</p>
                    </div>
                  </div>
                </div>

                {/* Painéis Analíticos */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Ranking de Workspaces por Uso */}
                  <div className="lg:col-span-7 bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
                    <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#d5dde5] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-[#003366]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#003366]">
                          Atividade por Workspace
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('workspaces')}
                        className="text-[11px] font-semibold text-[#003366] hover:underline cursor-pointer"
                      >
                        Ver todos
                      </button>
                    </div>

                    <div className="p-4 space-y-3.5">
                      {overview.workspaces.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">
                          Nenhum workspace cliente cadastrado ainda.
                        </p>
                      ) : (
                        overview.workspaces.slice(0, 8).map((ws) => {
                          const pct = Math.round((ws.totalReservations / maxReservationsByWs) * 100);
                          return (
                            <div key={ws.id} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-bold text-slate-800 truncate">
                                    {ws.name}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {ws.slug}
                                  </span>
                                  {!ws.active && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                                      Suspenso
                                    </span>
                                  )}
                                </div>
                                <span className="shrink-0 font-bold text-[#003366]">
                                  {ws.totalReservations} reservas
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#003366] transition-all"
                                  style={{ width: `${Math.max(pct, ws.totalReservations > 0 ? 6 : 2)}%` }}
                                />
                              </div>
                              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                                <span>{ws.userCount} usuários</span>
                                <span>•</span>
                                <span>{ws.environmentCount} ambientes</span>
                                <span>•</span>
                                <span>{ws.activeReservations} ativas agora</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Saúde de Reservas + Distribuição de Perfis */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
                      <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#d5dde5] flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#003366]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#003366]">
                          Status das Reservas Globais
                        </h3>
                      </div>
                      <div className="p-4 space-y-3">
                        {[
                          {
                            label: 'Ativas / Em uso',
                            count: overview.activeReservations,
                            color: 'bg-sky-600',
                          },
                          {
                            label: 'Concluídas (devolvidas)',
                            count: overview.completedReservations,
                            color: 'bg-emerald-600',
                          },
                          {
                            label: 'Canceladas',
                            count: overview.cancelledReservations,
                            color: 'bg-rose-500',
                          },
                        ].map((row) => {
                          const pct =
                            overview.totalReservations > 0
                              ? Math.round((row.count / overview.totalReservations) * 100)
                              : 0;
                          return (
                            <div key={row.label} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-slate-700 font-medium">{row.label}</span>
                                <span className="font-bold text-slate-800">
                                  {row.count} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${row.color}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}

                        <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3 text-center">
                          <div className="bg-slate-50 rounded p-2.5 border border-slate-200/70">
                            <p className="text-base font-extrabold text-[#003366]">
                              {overview.reservationsLast7Days}
                            </p>
                            <p className="text-[11px] text-slate-500">Últimos 7 dias</p>
                          </div>
                          <div className="bg-slate-50 rounded p-2.5 border border-slate-200/70">
                            <p className="text-base font-extrabold text-[#003366]">
                              {overview.reservationsLast30Days}
                            </p>
                            <p className="text-[11px] text-slate-500">Últimos 30 dias</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
                      <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#d5dde5] flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#003366]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#003366]">
                          Distribuição de Perfis
                        </h3>
                      </div>
                      <div className="p-4 grid grid-cols-3 gap-2.5 text-center">
                        <div className="p-3 rounded-md bg-amber-50 border border-amber-200">
                          <p className="text-lg font-extrabold text-amber-800">
                            {overview.ownersCount}
                          </p>
                          <p className="text-[11px] font-semibold text-amber-700">Proprietários</p>
                        </div>
                        <div className="p-3 rounded-md bg-sky-50 border border-sky-200">
                          <p className="text-lg font-extrabold text-sky-800">
                            {overview.adminsCount}
                          </p>
                          <p className="text-[11px] font-semibold text-sky-700">Admins</p>
                        </div>
                        <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                          <p className="text-lg font-extrabold text-slate-800">
                            {overview.commonUsersCount}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-600">Comuns</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ABA DE APROVAÇÕES PENDENTES */}
            {activeTab === 'approvals' && (
              <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
                <div className="bg-[#f8f9fa] px-4 py-3.5 border-b border-[#d5dde5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#003366]">
                      Solicitações de Cadastro Aguardando Aprovação
                    </h2>
                    <p className="text-xs text-slate-500">
                      Aprove ou recuse novos cadastros. Ao aprovar, o usuário e o workspace são ativados e notificados por e-mail.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold self-start sm:self-auto">
                    <Clock className="w-3.5 h-3.5" />
                    {pendingApprovals.length} pendente(s)
                  </span>
                </div>

                {pendingApprovals.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">
                      Nenhuma solicitação pendente de aprovação
                    </p>
                    <p className="text-xs text-slate-500">
                      Todos os cadastros recebidos até o momento já foram analisados.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#f1f5f9] text-slate-600 border-b border-[#d5dde5]">
                          <th className="py-2.5 px-4 font-bold">Solicitante (Gestor)</th>
                          <th className="py-2.5 px-3 font-bold">Contato / CPF</th>
                          <th className="py-2.5 px-3 font-bold">Unidade / Workspace</th>
                          <th className="py-2.5 px-3 font-bold">Data do Cadastro</th>
                          <th className="py-2.5 px-3 font-bold">Status</th>
                          <th className="py-2.5 px-4 font-bold text-right">Decisão</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e2e8f0]">
                        {pendingApprovals.map((item) => {
                          const busy = processingApprovalId === item.userId;
                          return (
                            <tr key={item.userId} className="hover:bg-amber-50/40">
                              <td className="py-3.5 px-4">
                                <p className="font-bold text-slate-800">{item.userName}</p>
                                <p className="text-[11px] font-mono text-slate-500">
                                  @{item.username} • {roleLabel(item.role)}
                                </p>
                              </td>
                              <td className="py-3.5 px-3">
                                <a
                                  href={`mailto:${item.email}`}
                                  className="text-[#003366] hover:underline font-medium block"
                                >
                                  {item.email}
                                </a>
                                <p className="text-[11px] text-slate-500">
                                  {[item.phone, item.cpf ? `CPF: ${item.cpf}` : null]
                                    .filter(Boolean)
                                    .join(' • ') || '—'}
                                </p>
                              </td>
                              <td className="py-3.5 px-3">
                                <p className="font-bold text-slate-800">{item.workspaceName}</p>
                                <p className="text-[11px] font-mono text-slate-500">
                                  {item.workspaceSlug}
                                </p>
                              </td>
                              <td className="py-3.5 px-3 text-slate-600">
                                {formatDateTime(item.requestedAt)}
                              </td>
                              <td className="py-3.5 px-3">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-300 text-[11px] font-bold">
                                  <Clock className="w-3 h-3" />
                                  Aguardando Aprovação
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleApproveRegistration(item)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700 transition cursor-pointer disabled:opacity-50"
                                  >
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>Aprovar Acesso</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleRejectRegistration(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-bold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 transition cursor-pointer disabled:opacity-50"
                                  >
                                    <UserX className="w-3.5 h-3.5" />
                                    <span>Recusar</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ABA 2: WORKSPACES */}
            {activeTab === 'workspaces' && (
              <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
                <div className="bg-[#f8f9fa] px-4 py-3.5 border-b border-[#d5dde5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#003366]">
                      Workspaces Cadastrados na Plataforma
                    </h2>
                    <p className="text-xs text-slate-500">
                      Visualize métricas por organização e controle o status de acesso de cada cliente
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={wsSearch}
                        onChange={(e) => setWsSearch(e.target.value)}
                        placeholder="Buscar nome ou slug..."
                        className="pl-8 pr-3 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                      />
                    </div>

                    <select
                      value={wsStatusFilter}
                      onChange={(e) =>
                        setWsStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                      }
                      className="px-2.5 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                    >
                      <option value="ALL">Todos os status</option>
                      <option value="ACTIVE">Somente Ativos</option>
                      <option value="INACTIVE">Somente Suspensos</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#f1f5f9] text-slate-600 border-b border-[#d5dde5]">
                        <th className="py-2.5 px-4 font-bold">Workspace</th>
                        <th className="py-2.5 px-3 font-bold text-center">Usuários</th>
                        <th className="py-2.5 px-3 font-bold text-center">Ambientes</th>
                        <th className="py-2.5 px-3 font-bold text-center">Chaves</th>
                        <th className="py-2.5 px-3 font-bold text-center">Reservas</th>
                        <th className="py-2.5 px-3 font-bold text-center">Bugs</th>
                        <th className="py-2.5 px-3 font-bold">Controle de Chaves & PIN</th>
                        <th className="py-2.5 px-3 font-bold">Status</th>
                        <th className="py-2.5 px-4 font-bold text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {filteredWorkspaces.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-10 text-center text-slate-500">
                            Nenhum workspace encontrado com os filtros informados.
                          </td>
                        </tr>
                      ) : (
                        filteredWorkspaces.map((ws) => {
                          const isReception = ws.keyControlMode === 'RECEPTION';
                          const pinOn = Boolean(ws.requirePickupPin);
                          return (
                          <tr key={ws.id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4">
                              <p className="font-bold text-slate-800">{ws.name}</p>
                              <p className="text-[11px] font-mono text-slate-500">
                                {ws.slug} • {formatDate(ws.createdAt)}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="font-bold text-slate-800">{ws.activeUserCount}</span>
                              <span className="text-slate-400"> / {ws.userCount}</span>
                            </td>
                            <td className="py-3 px-3 text-center font-semibold text-slate-700">
                              {ws.environmentCount}
                            </td>
                            <td className="py-3 px-3 text-center font-semibold text-slate-700">
                              {ws.keyCount}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="font-bold text-[#003366]">{ws.totalReservations}</span>
                              {ws.activeReservations > 0 && (
                                <span className="block text-[10px] text-emerald-700 font-semibold">
                                  {ws.activeReservations} ativa(s)
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {ws.openBugs > 0 ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[11px]">
                                  {ws.openBugs}
                                </span>
                              ) : (
                                <span className="text-slate-400">0</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={updatingWsId === ws.id}
                                  onClick={() =>
                                    handleUpdateWorkspaceKeySettings(
                                      ws.id,
                                      ws.name,
                                      isReception ? 'AUTOMATIC' : 'RECEPTION',
                                      pinOn
                                    )
                                  }
                                  title="Alternar entre Modo Automático e Modo Portaria (QR Code)"
                                  className={`px-2 py-1 rounded border text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                                    isReception
                                      ? 'bg-teal-50 text-teal-800 border-teal-300 hover:bg-teal-100'
                                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                                  }`}
                                >
                                  {isReception ? 'Portaria (QR)' : 'Automático'}
                                </button>
                                <button
                                  type="button"
                                  disabled={updatingWsId === ws.id}
                                  onClick={() =>
                                    handleUpdateWorkspaceKeySettings(
                                      ws.id,
                                      ws.name,
                                      isReception ? 'RECEPTION' : 'AUTOMATIC',
                                      !pinOn
                                    )
                                  }
                                  title="Ligar ou desligar a exigência de PIN de 4 dígitos na retirada"
                                  className={`px-2 py-1 rounded border text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                                    pinOn
                                      ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                                      : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-100'
                                  }`}
                                >
                                  PIN: {pinOn ? 'ON' : 'OFF'}
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              {ws.approvalStatus === 'PENDING' ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold bg-amber-50 text-amber-800 border-amber-300">
                                  Pendente Aprovação
                                </span>
                              ) : ws.approvalStatus === 'REJECTED' && !ws.active ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold bg-rose-50 text-rose-700 border-rose-200">
                                  Recusado
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold ${
                                    ws.active
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                >
                                  {ws.active ? 'Ativo' : 'Suspenso'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                disabled={updatingWsId === ws.id}
                                onClick={() => handleToggleWorkspace(ws.id, ws.active, ws.name)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-bold border transition cursor-pointer disabled:opacity-50 ${
                                  ws.active
                                    ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                                    : 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                                }`}
                              >
                                <Power className="w-3 h-3" />
                                <span>{ws.active ? 'Suspender' : 'Reativar'}</span>
                              </button>
                            </td>
                          </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ABA 3: USUÁRIOS GLOBAIS */}
            {activeTab === 'users' && (
              <div className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden">
                <div className="bg-[#f8f9fa] px-4 py-3.5 border-b border-[#d5dde5] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#003366]">
                      Diretório Global de Usuários
                    </h2>
                    <p className="text-xs text-slate-500">
                      Todos os usuários cadastrados em todos os workspaces da plataforma
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Nome, login ou e-mail..."
                        className="pl-8 pr-3 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                      />
                    </div>

                    <select
                      value={userWsFilter}
                      onChange={(e) => setUserWsFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                    >
                      <option value="ALL">Todos os workspaces</option>
                      {workspaceOptionsForUserFilter.map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                    >
                      <option value="ALL">Todos os perfis</option>
                      <option value="OWNER">Proprietário</option>
                      <option value="ADMIN">Administrador</option>
                      <option value="PORTARIA">Portaria</option>
                      <option value="COMMON">Usuário Comum</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#f1f5f9] text-slate-600 border-b border-[#d5dde5]">
                        <th className="py-2.5 px-4 font-bold">Usuário</th>
                        <th className="py-2.5 px-3 font-bold">Contato</th>
                        <th className="py-2.5 px-3 font-bold">Workspace</th>
                        <th className="py-2.5 px-3 font-bold">Perfil</th>
                        <th className="py-2.5 px-3 font-bold">Cadastro</th>
                        <th className="py-2.5 px-3 font-bold">Status</th>
                        <th className="py-2.5 px-4 font-bold text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            Nenhum usuário encontrado com os filtros aplicados.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4">
                              <p className="font-bold text-slate-800">{u.name}</p>
                              <p className="text-[11px] font-mono text-slate-500">@{u.username}</p>
                            </td>
                            <td className="py-3 px-3">
                              <a
                                href={`mailto:${u.email}`}
                                className="text-[#003366] hover:underline font-medium"
                              >
                                {u.email}
                              </a>
                              {u.phone && (
                                <p className="text-[11px] text-slate-500">{u.phone}</p>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-semibold text-slate-700">
                                {u.workspaceName || '—'}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400">
                                {u.workspaceSlug || ''}
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${roleBadgeStyle(
                                  u.role
                                )}`}
                              >
                                {roleLabel(u.role)}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-600">{formatDate(u.createdAt)}</td>
                            <td className="py-3 px-3">
                              {u.approvalStatus === 'PENDING' ? (
                                <span className="inline-flex px-2 py-0.5 rounded border text-[11px] font-bold bg-amber-50 text-amber-800 border-amber-300">
                                  Pendente
                                </span>
                              ) : u.approvalStatus === 'REJECTED' && !u.active ? (
                                <span className="inline-flex px-2 py-0.5 rounded border text-[11px] font-bold bg-rose-50 text-rose-700 border-rose-200">
                                  Recusado
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${
                                    u.active
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                >
                                  {u.active ? 'Ativo' : 'Inativo'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {u.role === 'SUPER_ADMIN' ? (
                                <span className="text-[11px] text-slate-400 italic">Protegido</span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={updatingUserId === u.id}
                                  onClick={() => handleToggleUser(u)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-bold border transition cursor-pointer disabled:opacity-50 ${
                                    u.active
                                      ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                                      : 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                                  }`}
                                >
                                  <Power className="w-3 h-3" />
                                  <span>{u.active ? 'Desativar' : 'Ativar'}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ABA 4: CENTRAL DE BUGS & SUPORTE */}
            {activeTab === 'bugs' && (
              <div className="space-y-4">
                <div className="bg-white border border-[#b8c2cc] rounded-lg px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#003366]">
                      Central de Reportes de Bugs & Suporte
                    </h2>
                    <p className="text-xs text-slate-500">
                      Cada reporte enviado pelos usuários também é encaminhado por e-mail para o suporte da LKSystem
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded border border-[#b8c2cc] overflow-hidden text-xs">
                      {[
                        { id: 'ALL', label: 'Todos' },
                        { id: 'OPEN', label: 'Abertos' },
                        { id: 'IN_PROGRESS', label: 'Em Análise' },
                        { id: 'RESOLVED', label: 'Resolvidos' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBugStatusFilter(opt.id)}
                          className={`px-3 py-1.5 font-semibold transition cursor-pointer ${
                            bugStatusFilter === opt.id
                              ? 'bg-[#003366] text-white'
                              : 'bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <select
                      value={bugSeverityFilter}
                      onChange={(e) => setBugSeverityFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                    >
                      <option value="ALL">Todas severidades</option>
                      <option value="CRITICAL">Crítica</option>
                      <option value="HIGH">Alta</option>
                      <option value="MEDIUM">Média</option>
                      <option value="LOW">Baixa</option>
                    </select>
                  </div>
                </div>

                {filteredBugs.length === 0 ? (
                  <div className="bg-white border border-[#b8c2cc] rounded-lg p-12 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">
                      Nenhum reporte encontrado para este filtro
                    </p>
                    <p className="text-xs text-slate-500">
                      Quando algum usuário reportar um erro pelo botão "Reportar Bug", ele aparecerá aqui.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBugs.map((bug) => {
                      const sev = severityStyle(bug.severity);
                      const st = bugStatusStyle(bug.status);
                      const draft = bugDrafts[bug.id] || {
                        status: (bug.status?.toUpperCase() as BugReportStatus) || 'OPEN',
                        adminNotes: bug.adminNotes || '',
                      };

                      return (
                        <div
                          key={bug.id}
                          className="bg-white border border-[#b8c2cc] rounded-lg overflow-hidden shadow-2xs"
                        >
                          <div className="bg-[#f8fafc] px-4 py-3 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${sev.cls}`}
                              >
                                {sev.label}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                                {categoryLabel(bug.category)}
                              </span>
                              <h3 className="text-sm font-bold text-slate-900">{bug.title}</h3>
                            </div>

                            <span
                              className={`px-2.5 py-0.5 rounded border text-[11px] font-bold ${st.cls}`}
                            >
                              {st.label}
                            </span>
                          </div>

                          <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                            {/* Detalhes do Reporte */}
                            <div className="lg:col-span-7 space-y-3">
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                  <Building2 className="w-3.5 h-3.5 text-[#003366]" />
                                  {bug.workspaceName || 'Workspace'}
                                  {bug.workspaceSlug && (
                                    <span className="font-mono text-[11px] text-slate-400">
                                      ({bug.workspaceSlug})
                                    </span>
                                  )}
                                </span>

                                <span className="inline-flex items-center gap-1.5">
                                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                                  <span>{bug.userName}</span>
                                  {bug.userEmail && (
                                    <a
                                      href={`mailto:${bug.userEmail}?subject=${encodeURIComponent(
                                        `[Reserva Fácil Suporte] ${bug.title}`
                                      )}`}
                                      className="text-[#003366] hover:underline font-medium"
                                    >
                                      ({bug.userEmail})
                                    </a>
                                  )}
                                </span>

                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <Clock className="w-3.5 h-3.5" />
                                  {formatDateTime(bug.createdAt)}
                                </span>
                              </div>

                              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded p-3 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {bug.description}
                              </div>

                              {bug.pageUrl && (
                                <a
                                  href={bug.pageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-[#003366] hover:underline break-all"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                  <span>{bug.pageUrl}</span>
                                </a>
                              )}
                            </div>

                            {/* Controle de Atendimento do Admin */}
                            <div className="lg:col-span-5 bg-[#f8fafc] border border-[#d5dde5] rounded-md p-3.5 space-y-3">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Status do Atendimento
                                </label>
                                <select
                                  value={draft.status}
                                  onChange={(e) =>
                                    setBugDrafts((prev) => ({
                                      ...prev,
                                      [bug.id]: {
                                        ...draft,
                                        status: e.target.value as BugReportStatus,
                                      },
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white focus:outline-none focus:border-[#003366]"
                                >
                                  <option value="OPEN">Aberto</option>
                                  <option value="IN_PROGRESS">Em Análise</option>
                                  <option value="RESOLVED">Resolvido</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Retorno / Notas do Suporte (visível ao usuário)
                                </label>
                                <textarea
                                  rows={3}
                                  value={draft.adminNotes}
                                  onChange={(e) =>
                                    setBugDrafts((prev) => ({
                                      ...prev,
                                      [bug.id]: {
                                        ...draft,
                                        adminNotes: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="Ex: Identificamos a causa e aplicamos a correção na versão atual..."
                                  className="w-full px-2.5 py-1.5 text-xs border border-[#b8c2cc] rounded bg-white resize-none focus:outline-none focus:border-[#003366]"
                                />
                              </div>

                              <button
                                type="button"
                                disabled={savingBugId === bug.id}
                                onClick={() => handleSaveBug(bug)}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded bg-[#003366] text-white hover:bg-[#002244] disabled:opacity-60 transition cursor-pointer"
                              >
                                {savingBugId === bug.id ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Salvando...</span>
                                  </>
                                ) : (
                                  <>
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Salvar Atendimento</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Rodapé */}
      <footer className="bg-white border-t border-[#b8c2cc] py-3 px-4 text-xs text-[#6c757d]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>RESERVA FÁCIL • Administração Global LKSystem</span>
          <span
            className="font-mono text-[11px] text-[#003366] font-semibold bg-[#eef4fb] px-1.5 py-0.5 rounded border border-[#d0e1f3]"
            title={`Commit: ${APP_VERSION.gitCommit} • Build: ${APP_VERSION.buildTime}`}
          >
            v{APP_VERSION.version} (build #{APP_VERSION.buildNumber})
          </span>
        </div>
      </footer>
    </div>
  );
};
