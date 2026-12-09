export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'OWNER' | 'PORTARIA' | 'COMMON';

export type KeyControlMode = 'AUTOMATIC' | 'RECEPTION';
export type KeyCustodyStatus =
  | 'AUTOMATIC'
  | 'PENDING_PICKUP'
  | 'PICKED_UP'
  | 'RETURNED'
  | 'OVERDUE';

export interface WorkspaceKeySettingsDto {
  keyControlMode?: KeyControlMode;
  requirePickupPin?: boolean;
}

export interface ErrorResponse {
  httpCode: number;
  message: string;
  timestamp: string;
}

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WorkspaceGetDto {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  approvalStatus?: ApprovalStatus;
  keyControlMode?: KeyControlMode;
  requirePickupPin?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceCreateDto {
  name: string;
  slug: string;
}

export interface WorkspaceUpdateDto {
  id: string;
  name: string;
  slug: string;
  active?: boolean;
}

export interface UserGetDto {
  id: string;
  workspaceId: string;
  workspaceSlug?: string;
  workspaceName?: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  cpf?: string;
  role: Role;
  active: boolean;
  approvalStatus?: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UserCreateDto {
  workspaceId: string;
  name: string;
  username: string;
  password: string;
  email: string;
  phone?: string;
  cpf?: string;
  role: Role;
}

export interface UserUpdateDto {
  id: string;
  name?: string;
  username?: string;
  password?: string;
  email?: string;
  phone?: string;
  cpf?: string;
  role?: Role;
  active?: boolean;
}

export interface UserProfileUpdateDto {
  name?: string;
  username?: string;
  password?: string;
  email?: string;
  phone?: string;
  cpf?: string;
}

export interface LoginRequestDto {
  login: string;
  password: string;
}

export interface LoginResponseDto {
  workspace: WorkspaceGetDto;
  user: UserGetDto;
  token: string;
  expiresIn: number;
}

export interface RegisterRequestDto {
  workspaceName: string;
  workspaceSlug: string;
  name: string;
  username: string;
  password: string;
  email: string;
  phone?: string;
  cpf?: string;
  moduleIds?: string[];
}

export interface RegisterResponseDto {
  workspace: WorkspaceGetDto;
  user: UserGetDto;
  token: string | null;
  expiresIn: number;
  pendingApproval?: boolean;
  message?: string;
}

export interface ForgotPasswordRequestDto {
  login: string;
}

export interface ResetPasswordRequestDto {
  token: string;
  newPassword: string;
}

export interface AuthMessageResponseDto {
  message: string;
}

export interface EnvironmentGetDto {
  id: string;
  workspaceId: string;
  workspaceSlug?: string;
  name: string;
  description?: string;
  capacity?: number;
  requiresApproval?: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EnvironmentCreateDto {
  workspaceId: string;
  name: string;
  description?: string;
  capacity?: number;
  requiresApproval?: boolean;
}

export interface EnvironmentUpdateDto {
  id: string;
  name?: string;
  description?: string;
  capacity?: number;
  requiresApproval?: boolean;
  active?: boolean;
}

export interface EnvironmentRecommendationRequestDto {
  workspaceId: string;
  requiredResources?: string[];
  resourceWeights?: Record<string, number>;
  minCapacity?: number;
  startTime?: string;
  endTime?: string;
}

export interface EnvironmentRecommendationItemDto {
  environmentId: string;
  environmentName: string;
  description?: string;
  capacity?: number;
  matchScore: number;
  matchPercentage: number;
  matchedResources: string[];
  missingResources: string[];
  available: boolean;
  keyStatus: string;
  reason: string;
}

export interface EnvironmentResourceGetDto {
  id: string;
  workspaceId: string;
  environmentId?: string | null;
  environmentName?: string | null;
  name: string;
  quantity?: number | null;
  weight?: number;
  operational: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EnvironmentResourceCreateDto {
  workspaceId: string;
  environmentId?: string | null;
  name: string;
  quantity?: number | null;
  weight?: number;
  operational?: boolean;
}

export interface EnvironmentResourceUpdateDto {
  id: string;
  environmentId?: string | null;
  name?: string;
  quantity?: number | null;
  weight?: number;
  operational?: boolean;
  active?: boolean;
}

export interface KeyGetDto {
  id: string;
  environmentId: string;
  code: string;
  available: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface KeyCreateDto {
  environmentId: string;
  code: string;
}

export interface KeyUpdateDto {
  id: string;
  code?: string;
  available?: boolean;
  active?: boolean;
}

export interface ModuleGetDto {
  id: string;
  slug: string;
  name?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ModuleCreateDto {
  slug: string;
  name?: string;
}

export interface ModuleUpdateDto {
  slug: string;
  name?: string;
  active: boolean;
}

export interface WorkspaceModuleGetDto {
  id: string;
  workspaceId: string;
  moduleId: string;
  moduleSlug: string;
  moduleName?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceModuleCreateDto {
  workspaceId: string;
  moduleId: string;
}

export interface WorkspaceModuleUpdateDto {
  id: string;
  active: boolean;
}

export type ReservationStatus = 'PENDING_APPROVAL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface ReservationGetDto {
  id: string;
  workspaceId: string;
  environmentId: string;
  environmentName: string;
  keyId: string;
  keyCode: string;
  keyAvailable: boolean;
  userId: string;
  userName: string;
  purpose?: string | null;
  startTime: string;
  endTime?: string | null;
  status: ReservationStatus;
  keyCustodyStatus?: KeyCustodyStatus;
  pickupPin?: string | null;
  pickedUpAt?: string | null;
  pickedUpByName?: string | null;
  returnedAt?: string | null;
  returnedByName?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface KeyScanResponseDto {
  keyId: string;
  keyCode: string;
  environmentId: string;
  environmentName: string;
  keyAvailable: boolean;
  keyControlMode: KeyControlMode;
  requirePickupPin: boolean;
  activeCustodyReservation?: ReservationGetDto | null;
  pendingPickupReservations: ReservationGetDto[];
}

export interface ReservationCreateDto {
  workspaceId: string;
  environmentId: string;
  keyId: string;
  userId?: string;
  purpose?: string;
  startTime?: string;
  endTime?: string;
}

export interface ReservationBatchCreateDto {
  workspaceId: string;
  userId?: string;
  environmentId: string;
  keyId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  daysOfWeek: number[]; // 1=Seg .. 7=Dom
  purpose?: string;
  skipConflicts?: boolean;
}

export interface ReservationBatchResponseDto {
  totalRequested: number;
  totalCreated: number;
  totalSkipped: number;
  skippedDates: string[];
  createdReservations: ReservationGetDto[];
}

export interface ReservationUpdateDto {
  id: string;
  purpose?: string;
  startTime?: string;
  endTime?: string;
  status?: ReservationStatus;
  active?: boolean;
}

export type ReservationHistoryAction =
  | 'CREATED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'UPDATED'
  | 'DELETED';

export interface ReservationHistoryGetDto {
  id: string;
  workspaceId: string;
  reservationId?: string | null;
  environmentId: string;
  environmentName: string;
  keyId: string;
  keyCode: string;
  userId: string;
  userName: string;
  action: ReservationHistoryAction;
  purpose?: string | null;
  startTime: string;
  endTime?: string | null;
  status: ReservationStatus;
  notes?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}



export interface ChatMessageDto {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequestDto {
  message: string;
  history?: ChatMessageDto[];
}

export interface ChatResponseDto {
  reply: string;
  actionsExecuted: string[];
  dataChanged: boolean;
}

export interface ChatbotStatusDto {
  enabled: boolean;
  model: string;
}

export interface PublicReservationSlotDto {
  startTime: string;
  endTime: string;
  purpose: string;
  responsibleName: string;
  ongoingNow: boolean;
  finished: boolean;
}

export interface PublicEnvironmentTodayDto {
  environmentId: string;
  environmentName: string;
  description?: string | null;
  capacity?: number | null;
  workspaceName: string;
  date: string;
  currentTime: string;
  occupiedNow: boolean;
  currentStatusLabel: string;
  nextStatusDetail: string;
  operationalResources: string[];
  todayReservations: PublicReservationSlotDto[];
}

export type BugReportCategory = 'BUG' | 'UI' | 'PERFORMANCE' | 'SUGGESTION' | 'OTHER';
export type BugReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type BugReportStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface BugReportCreateDto {
  title: string;
  category: BugReportCategory;
  severity: BugReportSeverity;
  description: string;
  pageUrl?: string;
}

export interface BugReportUpdateDto {
  status?: BugReportStatus;
  adminNotes?: string;
}

export interface BugReportGetDto {
  id: string;
  workspaceId: string;
  workspaceName?: string;
  workspaceSlug?: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  title: string;
  category: string;
  severity: string;
  description: string;
  pageUrl?: string | null;
  status: string;
  adminNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPendingApprovalDto {
  userId: string;
  userName: string;
  username: string;
  email: string;
  phone?: string | null;
  cpf?: string | null;
  role: Role;
  userApprovalStatus: ApprovalStatus;
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  workspaceApprovalStatus: ApprovalStatus;
  requestedAt: string;
}

export interface AdminWorkspaceSummaryDto {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  approvalStatus?: ApprovalStatus;
  keyControlMode: KeyControlMode;
  requirePickupPin: boolean;
  createdAt: string;
  userCount: number;
  activeUserCount: number;
  environmentCount: number;
  keyCount: number;
  resourceCount: number;
  activeReservations: number;
  totalReservations: number;
  openBugs: number;
}

export interface AdminOverviewDto {
  totalWorkspaces: number;
  activeWorkspaces: number;
  inactiveWorkspaces: number;
  totalUsers: number;
  activeUsers: number;
  ownersCount: number;
  adminsCount: number;
  commonUsersCount: number;
  totalEnvironments: number;
  totalKeys: number;
  totalResources: number;
  totalReservations: number;
  activeReservations: number;
  completedReservations: number;
  cancelledReservations: number;
  reservationsLast7Days: number;
  reservationsLast30Days: number;
  totalBugReports: number;
  openBugReports: number;
  inProgressBugReports: number;
  resolvedBugReports: number;
  pendingApprovalsCount?: number;
  workspaces: AdminWorkspaceSummaryDto[];
}
