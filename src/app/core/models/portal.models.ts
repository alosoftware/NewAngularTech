export interface PortalEnvelope<T> {
  success: boolean;
  errorcode: string;
  error?: string;
  data?: T;
}

export interface LoginPayload {
  login: string;
  password: string;
}

export type SecondFactorMethod = 'EMAIL_OTP' | 'PASSWORD_EMAIL_OTP' | 'PASSWORD_TOTP';

export interface SecondFactorChallenge {
  requiresSecondFactor: true;
  challengeToken: string;
  method: SecondFactorMethod;
  maskedDestination?: string;
  expiresInSeconds: number;
}

export interface PortalUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  roleCode: string;
  roleName: string;
  profileId: string;
  profileName: string;
  organizationId: string;
  isAdmin: boolean;
  isActive: boolean;
  mustChangePassword?: boolean;
}

export interface Preferences {
  colorMode: string;
  colorTheme: string;
  menuStyle: string;
  sidebarColorMode: string;
  layoutDensity: string;
  navigationLayout: string;
}

export interface Settings {
  siteName: string;
  companyName: string;
}

export interface MenuSection {
  id: string;
  name: string;
  parentId: string;
  sortOrder: number;
  icon: string;
}

export interface MenuItem {
  id: string;
  parentId: string;
  code: string;
  menuType: string;
  label: string;
  url: string;
  icon: string;
  section: string;
  sortOrder: number;
  permission: string;
  accessLevel: string;
  visualStyle: string;
  colorCode: string;
  altText: string;
}

export interface ShellData {
  user: PortalUser;
  preferences: Preferences;
  settings: Settings;
  systemVersions: VersionsPayload;
  menuSections: MenuSection[];
  menu: MenuItem[];
  mustChangePassword?: boolean;
}

export interface LoginSuccessResponse extends ShellData {
  token: string;
  mustChangePassword: boolean;
}

export type LoginResponse = LoginSuccessResponse | SecondFactorChallenge;

export interface PasswordRecoveryChoice {
  id: number;
  codice: string;
  label: string;
  placeholder: string;
  codice_fase_1: number;
  codice_fase_2: number;
}

export interface PasswordRecoveryResponse {
  method: string;
  success: boolean;
  errorcode: string;
  error?: string;
  choices?: PasswordRecoveryChoice[];
  otpLength?: number;
  otpExpiresInSeconds?: number;
  resendAfterSeconds?: number;
}

export interface DashboardTask {
  label: string;
  count: number;
  href: string;
  tone: string;
}

export interface DashboardDeadline {
  title: string;
  description: string;
  dueDate: string;
  urgency: string;
}

export interface DashboardData {
  periodLabel: string;
  activeEmployees: number;
  pendingPunches: number;
  pendingApprovals: number;
  workedHours: number | null;
  plannedHours: number | null;
  coverage: number;
  tasks: DashboardTask[];
  deadlines: DashboardDeadline[];
}

export interface Organization {
  id?: string;
  name: string;
  vatNumber: string;
  email: string;
  isActive: boolean;
  createdAt?: string;
}

export interface OrganizationsPayload {
  items: Organization[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  sortField: string;
  sortDirection: '' | 'asc' | 'desc';
}

export interface TestUiOption {
  code: string;
  label: string;
}

export interface TestUiItem {
  id?: string;
  uuid: string;
  code: string;
  name: string;
  legalName: string;
  shortLabel: string;
  vatNumber: string;
  taxCode: string;
  email: string;
  phone: string;
  website: string;
  profileId: string;
  referenceUserId: string;
  referenceUserLabel: string;
  menuIds: string[];
  category: string;
  salesChannels: string[];
  isActive: boolean;
  isFlagship: boolean;
  hasParking: boolean;
  employeesTiny: string;
  cashDesksSmall: string;
  stockItemsMedium: string;
  yearlyReceiptsInt: string;
  externalRefBigint: string;
  revenueDecimal: string;
  discountNumeric: string;
  averageTicketFloat: string;
  ratingDouble: string;
  openingTime: string;
  closingTime: string;
  openingDate: string;
  contractYear: string;
  lastInventoryAt: string;
  shortNote: string;
  description: string;
  internalNotes: string;
  legalNotes: string;
  configJson: string;
  codeBinaryHex: string;
  tokenVarbinaryHex: string;
  tinyBlobBase64: string;
  logoBlobBase64: string;
  attachmentMediumblobBase64: string;
  archiveLongblobBase64: string;
  latitude: string;
  longitude: string;
  geoPointWkt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TestUiPayload {
  items: TestUiItem[];
  categoryOptions: TestUiOption[];
  salesChannelOptions: TestUiOption[];
  profileOptions: TestUiOption[];
  menuOptions: TestUiOption[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  sortField: string;
  sortDirection: '' | 'asc' | 'desc';
}

export interface Role {
  id: string;
  code: string;
  name: string;
}

export interface Profile {
  id: string;
  code?: string;
  name: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  menuCount?: number;
  userCount?: number;
  menuIds?: string[];
}

export interface UserItem {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt?: string;
  loginMethod: string;
  roleId: string;
  roleName?: string;
  profileId: string;
  profileName?: string;
}

export interface UserPayload extends UserItem {
  password?: string;
}

export interface UsersPayload {
  users: UserItem[];
  roles: Role[];
  profiles: Profile[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  sortField: string;
  sortDirection: '' | 'asc' | 'desc';
}

export interface DeadlineUser {
  id: string;
  label: string;
}

export interface DeadlineItem {
  id?: string;
  title: string;
  description: string;
  dueDate: string;
  status: string;
  color: string;
  assignedUserId: string;
  assignedLabel?: string;
}

export interface DeadlinePayload {
  users: DeadlineUser[];
  items: DeadlineItem[];
}

export interface ProfileMenuNode {
  id: string;
  parentId: string;
  code: string;
  label: string;
  menuType: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ProfilesPayload {
  profiles: Profile[];
  menus: ProfileMenuNode[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  sortField: string;
  sortDirection: '' | 'asc' | 'desc';
}

export interface MenuAdminItem {
  id?: string;
  parentId: string;
  code: string;
  title: string;
  menuType: string;
  accessLevel: string;
  visualStyle: string;
  displayOrder: number;
  isActive: boolean;
  altText: string;
  link: string;
  colorCode: string;
  iconCode: string;
  sectionName: string;
  parentTitle?: string;
}

export interface MenuIconOption {
  code: string;
  label: string;
}

export interface MenuAdminSection {
  id: string;
  name: string;
  parentId: string;
  sortOrder: number;
  icon: string;
}

export interface MenusPayload {
  items: MenuAdminItem[];
  allItems?: MenuAdminItem[];
  sections: MenuAdminSection[];
  iconOptions: MenuIconOption[];
  page?: number;
  pageSize?: number;
  totalPages?: number;
  totalRecords?: number;
  sortField?: string;
  sortDirection?: '' | 'asc' | 'desc';
}

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  plainKey?: string;
  canCreatePunches: boolean;
  isActive: boolean;
  expiresAt: string;
  lastUsedAt: string;
  lastUsedIp: string;
  createdAt: string;
}

export interface ApiKeysPayload {
  items: ApiKeyItem[];
  generatedKey?: string;
}

export interface EmailChannelSettings {
  enabled: boolean;
  host: string;
  port: number;
  username: string;
  tls: boolean;
  passwordConfigured?: boolean;
}

export interface SmsChannelSettings {
  enabled: boolean;
  sender: string;
  phoneField: string;
  authKeyConfigured?: boolean;
  authSecretConfigured?: boolean;
}

export interface WhatsAppChannelSettings {
  status: string;
}

export interface CommunicationChannelsSettings {
  email: EmailChannelSettings;
  sms: SmsChannelSettings;
  whatsapp: WhatsAppChannelSettings;
  message?: string;
}

export interface FavoriteItem {
  id: string;
  pageTitle: string;
  fullUrl: string;
  createdAt: string;
  displayOrder: number;
  icon?: string;
  colorCode?: string;
}

export interface FavoritesPayload {
  items: FavoriteItem[];
  favorite?: boolean;
}

export interface HistoryItem {
  id: number;
  pageTitle: string;
  fullUrl: string;
  visitedAt: string;
}

export interface HistoryPayload {
  items: HistoryItem[];
}

export interface SystemLogItem {
  id: number;
  referenceCode: string;
  level: string;
  eventCode: string;
  message: string;
  userId: string;
  requestPath: string;
  requestParams: string;
  occurredAt: string;
}

export interface LogsPayload {
  items: SystemLogItem[];
}

export interface VersionsPayload {
  id: number;
  databaseVersion: string;
  softwareVersion: string;
  apiVersion: string;
  updatedAt: string;
}

export interface BackupPayload {
  databaseName: string;
  message?: string;
}

export interface ProfilePayload {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  loginMethod: string;
  totpReady: boolean;
  roleName: string;
  fullName: string;
  initials: string;
  photoData?: string;
  hasPhoto?: boolean;
  token?: string;
  mustChangePassword?: boolean;
}

export interface TotpSetupPayload {
  secret: string;
  otpauthUri: string;
}

export interface TotpConfirmationPayload {
  totpReady: boolean;
  recoveryCodes: string[];
}
