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
  menuSections: MenuSection[];
  menu: MenuItem[];
}

export interface LoginResponse extends ShellData {
  token: string;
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

export interface Role {
  id: string;
  code: string;
  name: string;
}

export interface Profile {
  id: string;
  name: string;
}

export interface UserItem {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  isActive: boolean;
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
