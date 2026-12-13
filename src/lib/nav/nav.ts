import {
  DashboardOutlined,
  Dashboard,
  DescriptionOutlined,
  Description,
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
  /** Label ringkas untuk nav bawah yang sempit. Falls back ke `label` kalau kosong. */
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
    label: 'Data Sasaran',
    to: '/sasaran',
    Icon: DescriptionOutlined,
    IconFilled: Description,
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

/**
 * Semua pengguna melihat menu yang sama.
 */
export function navItemsForUser(): NavItem[] {
  return NAV_ITEMS
}

export function bottomNavItemsForUser(): NavItem[] {
  // Notifikasi sudah punya lonceng di header atas HP, jadi slot nav bawah
  // dipakai untuk kedua form utama kader (Kunjungan Rumah & Kegiatan).
  return navItemsForUser()
    .filter(
      (item) =>
        item.to !== '/notifikasi' &&
        item.label !== 'Data Sasaran' &&
        item.label !== 'Kelola',
    )
    .slice(0, 5)
    .map((item) => ({ ...item, children: undefined }))
}
