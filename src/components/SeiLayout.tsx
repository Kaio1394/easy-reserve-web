import React, { useState } from 'react';
import { BugReportModal } from './BugReportModal';
import { ChatbotAssistant } from './ChatbotAssistant';
import { ReservaFacilLogo } from './ReservaFacilLogo';
import { useAuth } from '../context/AuthContext';
import { APP_VERSION } from '../version';
import {
  Bug,
  Building2,
  CalendarCheck,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MonitorSpeaker,
  Settings,
  Users,
} from 'lucide-react';

export type ActiveTab =
  | 'overview'
  | 'reservations'
  | 'reservation_history'
  | 'environments'
  | 'resources'
  | 'keys'
  | 'users'
  | 'settings';

interface SeiLayoutProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  showUsersTab?: boolean;
  onChatbotDataChanged?: () => void | Promise<void>;
  children: React.ReactNode;
}

export const SeiLayout: React.FC<SeiLayoutProps> = ({
  activeTab,
  onSelectTab,
  showUsersTab = true,
  onChatbotDataChanged,
  children,
}) => {
  const { user, workspace, workspaceModules, logout } = useAuth();
  const [bugModalOpen, setBugModalOpen] = useState(false);

  const unitName = workspace?.name || user?.workspaceName || 'Unidade Vinculada';

  const roleBadgeLabel =
    user?.role === 'OWNER'
      ? 'Proprietário'
      : user?.role === 'ADMIN'
      ? 'Administrador'
      : 'Usuário';

  // Módulos padrão obrigatórios (MOD-01 a MOD-06) sempre ficam habilitados se não houver restrição explícita (active === false)
  const disabledSlugs = new Set(
    workspaceModules.filter((wm) => !wm.active).map((wm) => wm.moduleSlug)
  );

  const isModuleEnabled = (code: string) => {
    return !disabledSlugs.has(code);
  };

  const allNavItems: {
    id: ActiveTab;
    label: string;
    code: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      id: 'overview',
      label: 'Painel de Consulta',
      code: 'MOD-01',
      icon: <LayoutDashboard className="w-4 h-4" />,
      visible: isModuleEnabled('MOD-01'),
    },
    {
      id: 'environments',
      label: 'Ambientes & Espaços',
      code: 'MOD-02',
      icon: <Building2 className="w-4 h-4" />,
      visible: isModuleEnabled('MOD-02'),
    },
    {
      id: 'resources',
      label: 'Elementos & Recursos',
      code: 'MOD-03',
      icon: <MonitorSpeaker className="w-4 h-4" />,
      visible: isModuleEnabled('MOD-03'),
    },
    {
      id: 'keys',
      label: 'Controle de Chaves',
      code: 'MOD-04',
      icon: <KeyRound className="w-4 h-4" />,
      visible: isModuleEnabled('MOD-04'),
    },
    {
      id: 'users',
      label: 'Servidores & Usuários',
      code: 'MOD-05',
      icon: <Users className="w-4 h-4" />,
      visible: showUsersTab && isModuleEnabled('MOD-05'),
    },
    {
      id: 'reservations',
      label: 'Reserva de Ambientes',
      code: 'MOD-06',
      icon: <CalendarCheck className="w-4 h-4" />,
      visible: isModuleEnabled('MOD-06'),
    },
    {
      id: 'settings',
      label: 'Configurações',
      code: 'MOD-07',
      icon: <Settings className="w-4 h-4" />,
      visible: isModuleEnabled('MOD-07'),
    },
  ];

  const navItems = allNavItems.filter((i) => i.visible);

  return (
    <div className="min-h-screen flex flex-col bg-[#eef1f4] text-[#1f2933]">
      {/* Barra Superior */}
      <header className="bg-[#003366] text-white border-b-2 border-[#002244] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ReservaFacilLogo className="w-9 h-9 drop-shadow-sm" />
            <div>
              <span className="text-xs sm:text-sm font-bold tracking-tight block leading-tight">
                RESERVA FÁCIL
              </span>
              <p className="text-[11px] text-[#b3c7dd] leading-tight mt-0.5">
                {unitName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              title="Abrir Meu Perfil e Configurações"
              className="hidden sm:flex flex-col items-end text-right hover:opacity-90 transition cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold">
                  {user?.name || user?.username}
                </span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border leading-none ${
                    user?.role === 'OWNER'
                      ? 'bg-amber-400/20 text-amber-200 border-amber-300/40'
                      : user?.role === 'ADMIN'
                      ? 'bg-sky-400/20 text-sky-200 border-sky-300/40'
                      : 'bg-slate-400/20 text-slate-200 border-slate-300/40'
                  }`}
                >
                  {roleBadgeLabel}
                </span>
              </div>
              <span className="text-[11px] text-[#b3c7dd]">{user?.email}</span>
            </button>

            <button
              type="button"
              onClick={() => setBugModalOpen(true)}
              title="Reportar um problema ou bug para o suporte"
              className="flex items-center gap-1.5 bg-white/10 hover:bg-amber-500/25 text-amber-100 border border-amber-300/30 px-2.5 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
            >
              <Bug className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden md:inline">Reportar Bug</span>
            </button>

            <button
              onClick={logout}
              title="Encerrar Sessão"
              className="flex items-center gap-1.5 bg-[#002244] hover:bg-red-900/80 text-white border border-white/15 px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Corpo com Menu Lateral + Área de Trabalho */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-[#b8c2cc] rounded overflow-hidden">
            <div className="bg-[#f8f9fa] px-3.5 py-2.5 border-b border-[#b8c2cc]">
              <span className="text-[11px] font-bold text-[#003366] uppercase tracking-wider">
                Menu de Operações
              </span>
            </div>

            <nav className="divide-y divide-[#e2e8f0]">
              {navItems.map((item) => {
                const isReservationGroup =
                  item.id === 'reservations' &&
                  (activeTab === 'reservations' || activeTab === 'reservation_history');
                const active = activeTab === item.id || isReservationGroup;

                return (
                  <div key={item.id}>
                    <button
                      onClick={() => onSelectTab(item.id)}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-xs transition cursor-pointer ${
                        active
                          ? 'bg-[#003366] text-white font-bold'
                          : 'text-[#333] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>

                    {item.id === 'reservations' && (
                      <div className="bg-[#f8fafc] border-t border-[#e2e8f0] divide-y divide-[#eef1f4]">
                        <button
                          type="button"
                          onClick={() => onSelectTab('reservations')}
                          className={`w-full pl-8 pr-3.5 py-2 flex items-center justify-between text-left text-[11px] transition cursor-pointer ${
                            activeTab === 'reservations'
                              ? 'bg-[#e6eef7] text-[#003366] font-bold border-l-4 border-[#003366]'
                              : 'text-[#495057] hover:bg-[#f1f5f9]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>Reservas Ativas & Nova</span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectTab('reservation_history')}
                          className={`w-full pl-8 pr-3.5 py-2 flex items-center justify-between text-left text-[11px] transition cursor-pointer ${
                            activeTab === 'reservation_history'
                              ? 'bg-[#e6eef7] text-[#003366] font-bold border-l-4 border-[#003366]'
                              : 'text-[#495057] hover:bg-[#f1f5f9]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <History className="w-3.5 h-3.5" />
                            <span>Histórico de Reservas</span>
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Área Principal */}
        <main className="lg:col-span-9">{children}</main>
      </div>

      {/* Rodapé */}
      <footer className="bg-white border-t border-[#b8c2cc] py-3 px-4 text-xs text-[#6c757d]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            RESERVA FÁCIL — Gestão de Espaços e Controle de Chaves
          </span>
          <span
            className="font-mono text-[11px] text-[#003366] font-semibold bg-[#eef4fb] px-1.5 py-0.5 rounded border border-[#d0e1f3]"
            title={`Commit: ${APP_VERSION.gitCommit} • Build: ${APP_VERSION.buildTime}`}
          >
            v{APP_VERSION.version} (build #{APP_VERSION.buildNumber})
          </span>
        </div>
      </footer>

      {/* Widget Flutuante do Assistente Virtual (MOD-08) no canto inferior direito */}
      {isModuleEnabled('MOD-08') && (
        <ChatbotAssistant
          userName={user?.name}
          workspaceName={unitName}
          onDataChanged={onChatbotDataChanged}
        />
      )}
      {/* Modal de Reporte de Bugs */}
      <BugReportModal open={bugModalOpen} onClose={() => setBugModalOpen(false)} />
    </div>
  );
};
