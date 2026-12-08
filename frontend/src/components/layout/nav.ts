import type { Icon } from '@phosphor-icons/react'
import {
  Bank,
  Car,
  ChartBar,
  ClipboardText,
  IdentificationBadge,
  Palette,
  Shapes,
  SlidersHorizontal,
  SquaresFour,
  Sun,
  UsersThree,
} from '@phosphor-icons/react'

export interface NavSubItem {
  labelKey: string
  defaultLabel: string
  to: string
  icon: Icon
}

export interface NavItem {
  label: string
  labelKey: string
  to: string
  icon: Icon
  end?: boolean
  superAdminOnly?: boolean
  globalStaffOnly?: boolean
  children?: NavSubItem[]
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export const TOP_NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    labelKey: 'nav.dashboard',
    to: '/',
    icon: SquaresFour,
    end: true,
  },
  {
    label: 'Requests',
    labelKey: 'nav.requests',
    to: '/requests',
    icon: ClipboardText,
  },
  {
    label: 'Reports',
    labelKey: 'nav.reports',
    to: '/reports',
    icon: ChartBar,
    superAdminOnly: true,
  },
  {
    label: 'Representatives',
    labelKey: 'nav.representatives',
    to: '/representatives',
    icon: IdentificationBadge,
    globalStaffOnly: true,
  },
  {
    label: 'Banks',
    labelKey: 'nav.banks',
    to: '/banks',
    icon: Bank,
    globalStaffOnly: true,
  },
  {
    label: 'Vehicle Settings',
    labelKey: 'nav.vehicleSettings',
    to: '/vehicle-settings',
    icon: Car,
    globalStaffOnly: true,
  },
  {
    label: 'Users',
    labelKey: 'nav.users',
    to: '/users',
    icon: UsersThree,
    globalStaffOnly: true,
  },
]

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Operate',
    items: [
      {
        label: 'Dashboard',
        labelKey: 'nav.dashboard',
        to: '/',
        icon: SquaresFour,
        end: true,
      },
      {
        label: 'Requests',
        labelKey: 'nav.requests',
        to: '/requests',
        icon: ClipboardText,
      },
      {
        label: 'Reports',
        labelKey: 'nav.reports',
        to: '/reports',
        icon: ChartBar,
        superAdminOnly: true,
      },
      {
        label: 'Representatives',
        labelKey: 'nav.representatives',
        to: '/representatives',
        icon: IdentificationBadge,
        globalStaffOnly: true,
      },
    ],
  },
  {
    title: 'Configure',
    items: [
      {
        label: 'Banks',
        labelKey: 'nav.banks',
        to: '/banks',
        icon: Bank,
        globalStaffOnly: true,
      },
      {
        label: 'Vehicle Settings',
        labelKey: 'nav.vehicleSettings',
        to: '/vehicle-settings',
        icon: Car,
        globalStaffOnly: true,
        children: [
          {
            labelKey: 'vehicleSettings.makesAndModels',
            defaultLabel: 'Makes & Models',
            to: '/vehicle-settings/makes',
            icon: Car,
          },
          {
            labelKey: 'vehicleSettings.trims',
            defaultLabel: 'Vehicle Trims',
            to: '/vehicle-settings/trims',
            icon: SlidersHorizontal,
          },
          {
            labelKey: 'vehicleSettings.categories',
            defaultLabel: 'Categories',
            to: '/vehicle-settings/categories',
            icon: Shapes,
          },
          {
            labelKey: 'vehicleSettings.sunroofs',
            defaultLabel: 'Sunroof Specs',
            to: '/vehicle-settings/sunroofs',
            icon: Sun,
          },
          {
            labelKey: 'vehicleSettings.colorPalette',
            defaultLabel: 'Color Palette',
            to: '/vehicle-settings/colors',
            icon: Palette,
          },
        ],
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Users',
        labelKey: 'nav.users',
        to: '/users',
        icon: UsersThree,
        globalStaffOnly: true,
      },
    ],
  },
]
