import {
  DashboardOutlined,
  Dashboard,
  AssignmentTurnedInOutlined,
  AssignmentTurnedIn,
  AssignmentOutlined,
  Assignment,
  ArticleOutlined,
  Article,
  NotificationsOutlined,
  Notifications,
  SettingsOutlined,
  Settings,
} from '@mui/icons-material'
import type { SvgIconProps } from '@mui/material/SvgIcon'
import type { AuthUser } from '@/lib/auth/auth'

export interface NavItem {
  label: string
  /** Label ringkas untuk nav bawah yang sempit. Falls back ke `label` kalau kosong. */
  shortLabel?: string
  to?: string
  Icon: React.ComponentType<SvgIconProps>
  IconFilled?: React.ComponentType<SvgIconProps>
  children?: NavItem[]
  isDropdownTrigger?: boolean
  adminOnly?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/',
    Icon: DashboardOutlined,
    IconFilled: Dashboard,
  },
  {
    label: 'Kunjungan Rumah',
    shortLabel: 'Kunjungan',
    to: '/kunjungan-rumah',
    Icon: AssignmentTurnedInOutlined,
    IconFilled: AssignmentTurnedIn,
  },
  {
    label: 'Form Kegiatan Pemberdayaan',
    shortLabel: 'Kegiatan',
    to: '/kegiatan',
    Icon: AssignmentOutlined,
    IconFilled: Assignment,
  },
  {
    label: 'Laporan',
    to: '/laporan',
    Icon: ArticleOutlined,
    IconFilled: Article,
  },
  {
    label: 'Notifikasi',
    to: '/notifikasi',
    Icon: NotificationsOutlined,
    IconFilled: Notifications,
  },
  {
    label: 'Kelola',
    to: '/kelola',
    Icon: SettingsOutlined,
    IconFilled: Settings,
    adminOnly: true,
  },
] as const

export function navItemsForUser(user?: AuthUser | null): NavItem[] {
  const isAdmin = Boolean(user?.isAdmin)
  return NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)
}

export function bottomNavItemsForUser(user?: AuthUser | null): NavItem[] {
  // Notifikasi sudah punya lonceng di header atas HP, jadi slot nav bawah
  // dipakai untuk kedua form utama kader (Kunjungan Rumah & Kegiatan).
  return navItemsForUser(user)
    .filter((item) => item.to !== '/notifikasi' && !item.adminOnly)
    .slice(0, 5)
    .map((item) => ({ ...item, children: undefined }))
}
