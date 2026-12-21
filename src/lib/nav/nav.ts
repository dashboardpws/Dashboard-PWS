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

export interface NavItem {
  label: string
  shortLabel?: string
  to?: string
  Icon: React.ComponentType<SvgIconProps>
  IconFilled?: React.ComponentType<SvgIconProps>
  children?: NavItem[]
  isDropdownTrigger?: boolean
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
  },
] as const

export function navItemsForUser(): NavItem[] {
  return NAV_ITEMS
}

export function bottomNavItemsForUser(): NavItem[] {
  return navItemsForUser()
    .filter((item) => item.to !== '/notifikasi' && item.label !== 'Kelola')
    .slice(0, 5)
    .map((item) => ({ ...item, children: undefined }))
}
