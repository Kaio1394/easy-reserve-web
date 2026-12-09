import type {
  AdminOverviewDto,
  AdminPendingApprovalDto,
  AdminWorkspaceSummaryDto,
  AuthMessageResponseDto,
  BugReportCreateDto,
  BugReportGetDto,
  BugReportUpdateDto,
  ChatbotStatusDto,
  ChatRequestDto,
  ChatResponseDto,
  EnvironmentCreateDto,
  EnvironmentGetDto,
  EnvironmentRecommendationItemDto,
  EnvironmentRecommendationRequestDto,
  EnvironmentResourceCreateDto,
  EnvironmentResourceGetDto,
  EnvironmentResourceUpdateDto,
  EnvironmentUpdateDto,
  ForgotPasswordRequestDto,
  KeyCreateDto,
  KeyGetDto,
  KeyScanResponseDto,
  KeyUpdateDto,
  LoginRequestDto,
  LoginResponseDto,
  ModuleCreateDto,
  ModuleGetDto,
  ModuleUpdateDto,
  PublicEnvironmentTodayDto,
  RegisterRequestDto,
  RegisterResponseDto,
  ReservationBatchCreateDto,
  ReservationBatchResponseDto,
  ReservationCreateDto,
  ReservationGetDto,
  ReservationHistoryGetDto,
  ReservationUpdateDto,
  ResetPasswordRequestDto,
  UserCreateDto,
  UserGetDto,
  UserProfileUpdateDto,
  UserUpdateDto,
  WorkspaceGetDto,
  WorkspaceKeySettingsDto,
  WorkspaceModuleCreateDto,
  WorkspaceModuleGetDto,
  WorkspaceModuleUpdateDto,
} from '../types/api';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://easy-reserve-api.72-60-158-216.sslip.io/api/v1'
    : 'http://localhost:9011/api/v1');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('sigea_token');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (response.status === 401 && !path.startsWith('/auth/')) {
    localStorage.removeItem('sigea_token');
    localStorage.removeItem('sigea_user');
    localStorage.removeItem('sigea_workspace');
    localStorage.removeItem('sigea_workspace_modules');
    sessionStorage.setItem('sigea_session_expired', '1');
    window.dispatchEvent(new Event('sigea:session-expired'));
    throw new Error('Sua sessão expirou. Faça login novamente.');
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Erro na comunicação com o servidor (HTTP ${response.status})`;
    throw new Error(errorMessage);
  }

  return data as T;
}

export const api = {
  auth: {
    login: (payload: LoginRequestDto) =>
      request<LoginResponseDto>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    register: (payload: RegisterRequestDto) =>
      request<RegisterResponseDto>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    forgotPassword: (payload: ForgotPasswordRequestDto) =>
      request<AuthMessageResponseDto>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    resetPassword: (payload: ResetPasswordRequestDto) =>
      request<AuthMessageResponseDto>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  workspaces: {
    findAll: () => request<WorkspaceGetDto[]>('/workspaces'),
    getCurrent: () => request<WorkspaceGetDto>('/workspaces/current'),
    updateKeySettings: (payload: WorkspaceKeySettingsDto) =>
      request<WorkspaceGetDto>('/workspaces/key-settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },

  users: {
    findAll: () => request<UserGetDto[]>('/users'),
    create: (payload: UserCreateDto) =>
      request<UserGetDto>('/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: UserUpdateDto) =>
      request<UserGetDto>('/users', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    updateProfile: (payload: UserProfileUpdateDto) =>
      request<UserGetDto>('/users/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>('/users', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      }),
  },

  environments: {
    findAll: () => request<EnvironmentGetDto[]>('/environments'),
    recommend: (payload: EnvironmentRecommendationRequestDto) =>
      request<EnvironmentRecommendationItemDto[]>('/environments/recommend', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    create: (payload: EnvironmentCreateDto) =>
      request<EnvironmentGetDto>('/environments', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: EnvironmentUpdateDto) =>
      request<EnvironmentGetDto>('/environments', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>('/environments', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      }),
  },

  environmentResources: {
    findAll: () => request<EnvironmentResourceGetDto[]>('/environment-resources'),
    create: (payload: EnvironmentResourceCreateDto) =>
      request<EnvironmentResourceGetDto>('/environment-resources', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: EnvironmentResourceUpdateDto) =>
      request<EnvironmentResourceGetDto>('/environment-resources', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>('/environment-resources', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      }),
  },

  keys: {
    findAll: () => request<KeyGetDto[]>('/keys'),
    scan: (id: string) => request<KeyScanResponseDto>(`/keys/${id}/scan`),
    create: (payload: KeyCreateDto) =>
      request<KeyGetDto>('/keys', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: KeyUpdateDto) =>
      request<KeyGetDto>('/keys', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>('/keys', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      }),
  },

  modules: {
    findAll: () => request<ModuleGetDto[]>('/modules'),
    create: (payload: ModuleCreateDto) =>
      request<ModuleGetDto>('/modules', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: ModuleUpdateDto) =>
      request<ModuleGetDto>('/modules', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (slug: string) =>
      request<void>('/modules', {
        method: 'DELETE',
        body: JSON.stringify({ slug }),
      }),
  },

  workspaceModules: {
    findAll: () => request<WorkspaceModuleGetDto[]>('/workspace-modules'),
    findAvailableModules: () => request<ModuleGetDto[]>('/workspace-modules/available'),
    create: (payload: WorkspaceModuleCreateDto) =>
      request<WorkspaceModuleGetDto>('/workspace-modules', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: WorkspaceModuleUpdateDto) =>
      request<WorkspaceModuleGetDto>('/workspace-modules', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>('/workspace-modules', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      }),
  },

  reservations: {
    findAll: () => request<ReservationGetDto[]>('/reservations'),
    create: (payload: ReservationCreateDto) =>
      request<ReservationGetDto>('/reservations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    createBatch: (payload: ReservationBatchCreateDto) =>
      request<ReservationBatchResponseDto>('/reservations/batch', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (payload: ReservationUpdateDto) =>
      request<ReservationGetDto>('/reservations', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      request<void>('/reservations', {
        method: 'DELETE',
        body: JSON.stringify({ id }),
      }),
    confirmPickup: (id: string, pin?: string) =>
      request<ReservationGetDto>(`/reservations/${id}/pickup`, {
        method: 'POST',
        body: JSON.stringify({ pin: pin || null }),
      }),
    confirmReturn: (id: string) =>
      request<ReservationGetDto>(`/reservations/${id}/return`, {
        method: 'POST',
      }),
    approve: (id: string) =>
      request<ReservationGetDto>(`/reservations/${id}/approve`, {
        method: 'POST',
      }),
    reject: (id: string, reason?: string) =>
      request<ReservationGetDto>(
        `/reservations/${id}/reject${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`,
        { method: 'POST' }
      ),
  },

  reservationHistories: {
    findAll: () => request<ReservationHistoryGetDto[]>('/reservation-histories'),
    findByEnvironmentId: (environmentId: string) =>
      request<ReservationHistoryGetDto[]>(`/reservation-histories/environment/${environmentId}`),
  },

  chatbot: {
    status: () => request<ChatbotStatusDto>('/chatbot/status'),
    sendMessage: (payload: ChatRequestDto) =>
      request<ChatResponseDto>('/chatbot/message', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  publicEnvironments: {
    getTodaySchedule: async (environmentId: string): Promise<PublicEnvironmentTodayDto> => {
      const response = await fetch(`${API_BASE_URL}/public/environments/${environmentId}/today`, {
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message || `Ambiente não encontrado (HTTP ${response.status})`);
      }
      return data as PublicEnvironmentTodayDto;
    },
  },

  bugReports: {
    create: (payload: BugReportCreateDto) =>
      request<BugReportGetDto>('/bug-reports', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    findMine: () => request<BugReportGetDto[]>('/bug-reports/mine'),
  },

  admin: {
    getOverview: () => request<AdminOverviewDto>('/admin/overview'),
    getAllUsers: () => request<UserGetDto[]>('/admin/users'),
    getPendingApprovals: () => request<AdminPendingApprovalDto[]>('/admin/approvals/pending'),
    approveUserRegistration: (id: string) =>
      request<UserGetDto>(`/admin/approvals/users/${id}/approve`, {
        method: 'POST',
      }),
    rejectUserRegistration: (id: string) =>
      request<UserGetDto>(`/admin/approvals/users/${id}/reject`, {
        method: 'POST',
      }),
    updateWorkspaceStatus: (id: string, active: boolean) =>
      request<AdminWorkspaceSummaryDto>(`/admin/workspaces/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ active }),
      }),
    updateWorkspaceKeySettings: (id: string, payload: WorkspaceKeySettingsDto) =>
      request<AdminWorkspaceSummaryDto>(`/admin/workspaces/${id}/key-settings`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    updateUserStatus: (id: string, active: boolean) =>
      request<UserGetDto>(`/admin/users/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ active }),
      }),
    getBugReports: () => request<BugReportGetDto[]>('/admin/bugs'),
    updateBugReport: (id: string, payload: BugReportUpdateDto) =>
      request<BugReportGetDto>(`/admin/bugs/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },
};
