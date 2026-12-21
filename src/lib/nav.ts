// Single source of truth for primary navigation, shared by the desktop side rail
// (SideRail.vue) and the mobile FAB sheet (BottomNav.vue). Ordering follows the
// action-queue redesign: Pipeline sits near the top since it's the daily driver.
import {
  HomeIcon,
  Squares2X2Icon,
  ChartBarIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
  ClipboardDocumentIcon,
  ClipboardDocumentCheckIcon,
  UsersIcon,
  PlusIcon,
  SparklesIcon,
  ExclamationCircleIcon,
  CheckBadgeIcon,
  BuildingOffice2Icon,
  KeyIcon
} from '@heroicons/vue/24/outline'
import type { Permission } from '@/lib/permissions'

export interface NavItem {
  name: string
  to: string
  icon: unknown
  permission?: Permission | Permission[] // when set, only shown to roles granted this (any, if a list)
  exact?: boolean // match the path exactly (Home)
  // Sub-items nested under this one in the desktop rail (SideRail), collapsed behind
  // an expand arrow so the Pipeline family doesn't crowd the rail with top-level rows.
  // BottomNav ignores this — it flattens groups back into a single list, since
  // the mobile sheet has room and users expect a flat scroll there.
  children?: NavItem[]
}

export const NAV_ITEMS: NavItem[] = [
  { name: 'Home', to: '/', icon: HomeIcon, permission: 'home:access', exact: true },
  {
    name: 'Pipeline',
    to: '/crm',
    icon: Squares2X2Icon,
    permission: ['pipeline:view', 'pipeline:view-own'],
    children: [
      { name: 'Calendar', to: '/crm/calendar', icon: CalendarDaysIcon, permission: ['pipeline:view', 'pipeline:view-own'] },
      { name: 'Intelligence', to: '/crm/intelligence', icon: SparklesIcon, permission: 'pipeline:intelligence', exact: true },
      { name: 'Lost Insights', to: '/crm/intelligence/lost', icon: ExclamationCircleIcon, permission: 'pipeline:intelligence' },
      { name: 'Data Quality', to: '/crm/intelligence/quality', icon: CheckBadgeIcon, permission: 'pipeline:intelligence' },
      { name: 'Report', to: '/crm/report', icon: ChartBarIcon, permission: 'pipeline:report' }
    ]
  },
  { name: 'Function Chart', to: '/function-chart', icon: CalendarDaysIcon, permission: 'function:view' },
  { name: 'Chat', to: '/chat', icon: ChatBubbleLeftRightIcon, permission: 'chat:access' },
  { name: 'New RFP', to: '/rfp/new', icon: PlusIcon, permission: 'rfp:create' },
  { name: 'RFP History', to: '/rfp', icon: ClipboardDocumentListIcon, permission: 'rfp:view' },
  { name: 'Tactical Offer', to: '/tactical-offer', icon: DocumentTextIcon },
  { name: 'Contract', to: '/contract', icon: DocumentTextIcon, permission: 'contract:access' },
  { name: 'My Requests', to: '/my-requests', icon: ClipboardDocumentCheckIcon },
  { name: 'Survey Admin', to: '/survey/admin', icon: ClipboardDocumentIcon, permission: 'survey:view' },
  { name: 'Company Analytics', to: '/analytics/companies', icon: BuildingOffice2Icon, permission: 'analytics:view' },
  { name: 'Team & Access', to: '/users', icon: UsersIcon, permission: 'users:access' },
  { name: 'MCP Access', to: '/mcp', icon: KeyIcon, permission: 'mcp:access' }
]

/** Flattens groups back into a single list — used by BottomNav (mobile has room). */
export function flattenNavItems(items: NavItem[]): NavItem[] {
  return items.flatMap(item => (item.children?.length ? [item, ...item.children] : [item]))
}

/** Page search and navigation use the same names, destinations and permissions. */
export function searchablePages(canAccess: (permission: Permission) => boolean) {
  return flattenNavItems(NAV_ITEMS)
    .filter(item => {
      if (!item.permission) return true
      return Array.isArray(item.permission) ? item.permission.some(canAccess) : canAccess(item.permission)
    })
    .map(item => ({ id: `page-${item.to}`, name: item.name, type: 'Page', path: item.to }))
}

// Active-state test shared by both nav surfaces. Home matches exactly; everything
// else matches on path prefix so nested routes (e.g. /rfp/:id) stay highlighted.
// /crm is special-cased so its child routes don't also light up Pipeline.
export function isNavActive(item: NavItem, path: string): boolean {
  if (item.exact) return path === item.to
  if (item.to === '/crm') return path === '/crm'
  if (item.to === '/rfp') return path === '/rfp'
  return path.startsWith(item.to)
}
