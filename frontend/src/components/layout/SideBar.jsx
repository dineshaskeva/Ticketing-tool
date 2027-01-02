import { NavLink, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Bot, ChevronDown, ChevronRight, RefreshCw, X } from 'lucide-react'
import { images } from '@/assets/assets'
import { isStaffRole, normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { selectTicketSettings } from '@/redux/slices/financeSlice'
import { resetDemoData } from '@/redux/slices/platformSlice'
import { cn } from '@/utils/helpers/cn'
import { Button } from '@/components/elements'

// The standard green (current and older saved value) uses the theme colours in global.css
const STANDARD_SIDEBAR_COLORS = ['#14532D', '#15803D']

export function SideBar({
  isMobile = false,
  collapsed,
  companyName,
  expandedGroups,
  navItems,
  setMobileOpen,
  toggleGroup,
}) {
  const dispatch = useDispatch()
  const store = useStore()
  const location = useLocation()
  const shouldReduceMotion = useReducedMotion()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const ticketSettingsMap = useSelector((s) => s.finance.ticketSettings)
  const firstName = currentUser?.name?.split(' ')[0] || 'User'

  const isIconOnly = !isMobile && collapsed
  const canonical = normalizeRole(currentUser?.role)
  const isSuper = canonical === 'SUPER_ADMIN'
  const applyTenantBrand = isStaffRole(canonical) && currentUser?.companyId
  const tSettings = applyTenantBrand ? selectTicketSettings(store.getState(), currentUser.companyId) : null
  const brandCfg = tSettings?.brandingSettings || {}
  const profileCfg = tSettings?.businessProfile || {}
  const sideCfg = tSettings?.sidebarSettings || {}
  const logoSrc =
    applyTenantBrand && (profileCfg.logoUrl || brandCfg.logoUrl)
      ? profileCfg.logoUrl || brandCfg.logoUrl
      : images.logo
  const displayBrandName =
    applyTenantBrand && brandCfg.crmDisplayName ? brandCfg.crmDisplayName : 'ASK EVA'
  const displayTagline = applyTenantBrand
    ? brandCfg.sidebarTagline || companyName
    : isSuper
    ? 'Ticketing Cloud'
    : companyName
  const sidebarBg = applyTenantBrand ? brandCfg.sidebarBgColor : null
  // White is the untouched default in sidebar settings, so the branding text colour wins over it
  const customText = sideCfg.textColor?.toUpperCase() === '#FFFFFF' ? null : sideCfg.textColor
  const sidebarText = customText || brandCfg.sidebarTextColor || '#FFFFFF'
  // Selected item swaps the two colours, so it stays readable with any brand
  const customSidebarStyle =
    sidebarBg && !STANDARD_SIDEBAR_COLORS.includes(sidebarBg.toUpperCase())
      ? {
          '--sidebar-bg': sidebarBg,
          '--sidebar-text': sidebarText,
          '--sidebar-active-bg': sidebarText,
          '--sidebar-active-text': sidebarBg,
        }
      : undefined

  void ticketSettingsMap

  return (
    <div
      className="stack-column h-100 app-layout-column askeva-sidebar-bg"
      style={customSidebarStyle}
    >
      {/* Brand Header */}
      <div className="row between keep-size pr-4 app-layout-bar">
        <div className="row-lg-shrink">
          {(!applyTenantBrand || sideCfg.showLogo !== false) && (
            <img
              src={logoSrc}
              alt="Workspace Logo"
              className="no-shrink-rounded-3 shadow fit-cover size-9 bg-white-10 app-layout-image"
            />
          )}
          {!isIconOnly && (
            <div className={cn('can-shrink', !isMobile && 'is-hidden app-layout-block-not-mobile')}>
              {(!applyTenantBrand || sideCfg.showBusinessName !== false) && (
                <div className="text-body ellipsis bold tracking-0-025em">
                  {displayBrandName}
                </div>
              )}
              {(!applyTenantBrand || sideCfg.showTagline !== false) && (
                <div className="text-11px ellipsis app-layout-display-tagline-text">{displayTagline}</div>
              )}
            </div>
          )}
        </div>
        {isMobile && (
          <Button
            variant="plain"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="p-1-5-rounded-2 sidebar-hover app-layout-close-navigation-button"
          >
            <X className="icon-lg" />
          </Button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="stack-tight overflow-y-auto fill-space app-layout-sidebar-navigation-nav askeva-sidebar-scroll" aria-label="Sidebar Navigation">
        {navItems.map((item, idx) => {
          if (item.children) {
            const GroupIcon = item.icon
            const isOpen = Boolean(expandedGroups[item.id])
            const hasActiveChild = item.children.some((c) =>
              c.end ? location.pathname === c.to : location.pathname.startsWith(c.to)
            )
            if (isIconOnly) {
              return (
                <div key={item.id} className="stack-tight pb-1 pad-top app-layout-stack">
                  {item.children.map((child) => {
                    const ChildIcon = child.icon
                    const isActive = child.end
                      ? location.pathname === child.to
                      : location.pathname.startsWith(child.to)
                    return (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        end={child.end}
                        className={cn(
                          'app-layout-link',
                          isActive ? 'app-layout-link-active' : 'app-layout-link-inactive'
                        )}
                      >
                        {isActive && (
                          <span className="app-layout-label askeva-sidebar-active" />
                        )}
                        <ChildIcon className="app-layout-child-icon" />
                      </NavLink>
                    )
                  })}
                </div>
              )
            }
            return (
              <div key={item.id} className="pad-top">
                <Button
                  variant="plain"
                  onClick={() => toggleGroup(item.id)}
                  className={cn(
                    'app-layout-toggle-group-button',
                    'sidebar-hover',
                    hasActiveChild ? 'sidebar-group-current' : 'app-layout-toggle-group-button-not-active-child',
                    !isMobile && 'app-layout-toggle-group-button-not-mobile'
                  )}
                >
                  <span className="row ellipsis gap-2">
                    <GroupIcon className="icon-sm-fixed" />
                    <span className="ellipsis">{item.groupLabel}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="icon-sm-fixed" />
                  ) : (
                    <ChevronRight className="icon-sm-fixed" />
                  )}
                </Button>
                {isOpen && (
                  <div className="stack-0-5 mt-1 app-layout-stack-2">
                    {item.children.map((child) => {
                      const ChildIcon = child.icon
                      const isActive = child.end
                        ? location.pathname === child.to
                        : location.pathname.startsWith(child.to)
                      return (
                        <NavLink
                          key={child.to}
                          to={child.to}
                          end={child.end}
                          onClick={() => isMobile && setMobileOpen(false)}
                          className={cn(
                            'app-layout-label-link',
                            isActive
                              ? 'app-layout-link-active'
                              : 'app-layout-label-link-inactive',
                            !isMobile && 'app-layout-label-link-not-mobile'
                          )}
                        >
                          {isActive && (
                            <motion.span
                              layoutId={isMobile || shouldReduceMotion ? undefined : 'activeNav'}
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              className="app-layout-label askeva-sidebar-active"
                            />
                          )}
                          <ChildIcon className="app-layout-child-icon-2" />
                          <span className={cn('ellipsis fill-space relative-z-10', !isMobile && 'is-hidden app-layout-block-not-mobile')}>
                            {child.label}
                          </span>
                        </NavLink>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          }

          if (item.header) {
            if (isIconOnly) return <div key={`hdr-${idx}`} className="mb-2 mt-2 sidebar-divider" />
            return (
              <div
                key={`hdr-${idx}`}
                className={cn(
                  'app-layout-header-text',
                  idx === 0 && 'pad-top',
                  !isMobile && 'is-hidden app-layout-block-not-mobile'
                )}
              >
                {item.header}
              </div>
            )
          }

          const Icon = item.icon
          const isActive = item.end
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to)

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => isMobile && setMobileOpen(false)}
              className={cn(
                'app-layout-link-2',
                isActive
                  ? 'app-layout-link-active'
                  : 'app-layout-label-link-inactive',
                isIconOnly ? 'app-layout-link-2-icon-only' : !isMobile && 'app-layout-label-link-not-mobile'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={isMobile || shouldReduceMotion ? undefined : 'activeNav'}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="app-layout-label askeva-sidebar-active"
                />
              )}
              <Icon
                className={cn(
                  'app-layout-child-icon-2',
                  !isActive && 'app-layout-icon-inactive'
                )}
              />
              {!isIconOnly && (
                <span className={cn('ellipsis fill-space relative-z-10', !isMobile && 'is-hidden app-layout-block-not-mobile')}>
                  {item.label}
                </span>
              )}
              {!isIconOnly && typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={cn(
                    'app-layout-badge-label',
                    isActive ? 'app-layout-badge-label-active' : 'sidebar-count',
                    !isMobile && 'app-layout-badge-label-not-mobile'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Bottom Actions */}
      {!isIconOnly && isSuper ? (
        <div className={cn('stack-xs keep-size p-3-5 app-layout-reset-demo-data-stack', !isMobile && 'is-hidden app-layout-block-not-mobile')}>
          <Button
            variant="plain"
            onClick={() => dispatch(resetDemoData())}
            className="row text-small text-semibold full-width clickable app-layout-reset-demo-data-button"
          >
            <RefreshCw className="icon-sm" />
            <span>Reset Demo Data</span>
          </Button>
        </div>
      ) : !isIconOnly && normalizeRole(currentUser?.role) === 'BUSINESS_OWNER' ? null : (
        !isIconOnly && (
          <div className="keep-size p-3-5 app-layout-hi-block">
            <div
              className={cn(
                'app-layout-hi-panel',
                !isMobile && 'app-layout-toggle-group-button-not-mobile'
              )}
            >
              <div className="row rounded-full size-8 keep-size justify-center app-layout-icon-box">
                <Bot className="icon-md" />
              </div>
              <div className="can-shrink">
                <div className="text-11px ellipsis text-semibold">
                  Hi {firstName}, I'm Eva
                </div>
                <div className="ellipsis text-10px app-layout-support-assistant-text">
                  Your support assistant
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  )
}
