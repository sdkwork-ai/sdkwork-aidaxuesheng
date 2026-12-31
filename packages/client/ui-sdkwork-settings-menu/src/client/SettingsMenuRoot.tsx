/**
 * Settings menu root: the mode rail's bottom-pinned trigger (the hover
 * settings menu) plus the centered modal panel with the section nav rail
 * (figma 501:29947, 1080x700). The menu pops to the right of the trigger on
 * hover/focus/click: a header row with the account identity, the account
 * group (the usage card, the Token Plan wallet card, a sign-in row while a
 * provider advertises one, membership/points rows when the account provider
 * publishes them), the settings destination and the 偏好与支持 family
 * (appearance → theme submenu, About when available), the desktop shell group
 * (desktop plugins → plugin manager window, check-for-updates → desktop
 * updater, quit) migrated from the native application menu the shell hides on
 * Windows/Linux, and the pinned sign-out footer row.
 *
 * The SDKWork cloud-console surfaces are deliberately absent from this
 * popover: 公众号账号, 小程序账号, 域名管理, 证书管理, 我的应用部署, and
 * 中转站 API Key 管理 are console administration, not commands of this
 * product's menu, and the help/feedback rows are gone with them (帮助 had no
 * center behind it — only a "coming soon" toast — and 反馈 is a console
 * channel). Their root-scoped seats stay DECLARED in `index.ts`: a registrant
 * whose grant is missing throws `SlotOwnershipError` and takes the whole
 * `mode.rail.settings` entry down, so the seat table is the runtime permission
 * for those plugins, not an entry list. Bringing an entry back is therefore a
 * row plus its host slot here, not a contract change. The upstream 账号与平台
 * and 业务与部署 families are consequently not mounted: every child they could
 * contain is hidden, and an empty family must not be painted.
 *
 * The 角色与兴趣 persona row is absent for the same product reason: this build
 * keeps the picker to its first-run gate, so the popover offers no entry for
 * it. The `ctx.persona` seam stays provided (index.ts) and the persona plugin
 * keeps binding its source, so the feature itself is untouched; restoring the
 * row means restoring its injected share (the `persona` hook and
 * `openPersona`) together with the row, not rebuilding the feature.
 *
 * The wallet card's top-up action opens the points purchase modal the
 * token-plan plugin contributes through `settings.pointsRecharge`; it is a
 * seat of its own because the popover unmounts its content on close and a
 * payment surface must outlive it.
 * Modal open state, active section id, and the provider row a deep link asks
 * the section to reveal live in the declared store; the popover's own open
 * state stays component-local viewing state. The onboarding coordinator mounts
 * exactly one ordered registrant while the sessions-derived empty-Hero fact is
 * active. Visible dialog chrome belongs to the step, so a mounted-but-deciding
 * step paints nothing here.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import {
  IconAgentPresetOutlineRegular, IconCloseOutlineRegular, IconDarkOutlineRegular,
  IconDataOutlineRegular, IconFollowsystemOutlineRegular, IconInfoOutlineRegular,
  IconLightOutlineRegular, IconPanelLeftOutlineRegular, IconPersonalizationOutlineRegular,
  IconQuestionOutlineRegular, IconRefreshOutlineRegular, IconSettingsOutlineRegular,
  IconShieldOutlineRegular, IconSkillOutlineRegular, IconUserOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { IconCoinOutline16, IconCrownOutline16, IconLogoutOutline14, IconPowerOutline14 } from './sdkwork-icons.tsx'
import { IconCheckOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { MENU_FLYOUT_WIDTH, SubmenuMenu, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { MenuEntry, SubmenuEntry } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { SettingsMenuRootComponentProps, SettingsSectionRow } from './shell-contract.ts'
import type {
  AccountProfile,
  EnterpriseSeatAssignment,
  EnterpriseSeatPool,
  EnterpriseSeatSource,
} from './account.ts'
import type { SettingsMenuKey } from './locales.ts'
import css from './SettingsMenuRoot.module.css'

/** Localized copy key naming one enterprise certification state. */
function verificationLabelKey(status: AccountProfile['enterpriseVerificationStatus']): SettingsMenuKey {
  switch (status) {
    case 'verified': return 'enterprise.verification.verified'
    case 'pending': return 'enterprise.verification.pending'
    case 'rejected': return 'enterprise.verification.rejected'
    case 'expired': return 'enterprise.verification.expired'
    case 'revoked': return 'enterprise.verification.revoked'
    case 'unverified': return 'enterprise.verification.unverified'
    default: return 'enterprise.verification.unknown'
  }
}

/** Semantic color treatment shared by the enterprise status pill. */
function verificationToneClass(status: AccountProfile['enterpriseVerificationStatus']): string {
  switch (status) {
    case 'verified': return css.statusVerified
    case 'pending': return css.statusPending
    case 'rejected':
    case 'expired':
    case 'revoked': return css.statusDanger
    default: return css.statusUnverified
  }
}

/** Localized label key for one seat allocation source. */
function seatSourceKey(source: EnterpriseSeatSource): SettingsMenuKey {
  switch (source) {
    case 'direct': return 'seat.source.direct'
    case 'dept_auto': return 'seat.source.dept_auto'
    case 'dept_login': return 'seat.source.dept_login'
    case 'external': return 'seat.source.external'
  }
}

/** Localized label key for one occupied seat state. */
function seatStateKey(state: EnterpriseSeatAssignment['state']): SettingsMenuKey {
  return state === 'suspended' ? 'seat.state.suspended' : 'seat.state.active'
}

/** Compact seat-pool summary for the narrow identity block. */
function seatPoolSummary(
  pool: EnterpriseSeatPool,
  t: (key: SettingsMenuKey, params?: Record<string, string>) => string,
): string {
  if (!pool.hasSubscription) return t('seat.pool.noSubscription')
  if (pool.managementScope === 'departments') {
    return t('seat.pool.restrictedCompact', {
      used: String(pool.inScopeSeatsUsed ?? 0),
      available: String(pool.seatsAvailable ?? 0),
    })
  }
  return t('seat.pool.compact', {
    used: String(pool.seatsUsed ?? 0),
    total: String(pool.seatsPurchased ?? 0),
    available: String(pool.seatsAvailable ?? 0),
  })
}

/** Nav glyph by section id; unknown ids fall back to the settings gear. */
function navIcon(id: string) {
  // The About page (`ui-sdkwork-about`): the info glyph separates reference
  // material from the configuration pages above it.
  if (id === 'about') return <IconInfoOutlineRegular className={css.navIcon} size={16} />
  // The sidebar's own page (`ui-sdkwork-sidebar`) draws the column's glyph.
  if (id === 'sidebar-layout') return <IconPanelLeftOutlineRegular className={css.navIcon} size={16} />
  // The account's own page (`ui-sdkwork-profile`): the person glyph matches
  // the identity row the popover shows for the same account.
  if (id === 'profile') return <IconUserOutlineRegular className={css.navIcon} size={16} />
  if (id === 'models') return <IconDataOutlineRegular className={css.navIcon} size={16} />
  // The Token Plan plugin's plan/points page: same coin glyph as the wallet
  // card so the settings row and the account summary agree.
  if (id === 'points') return <IconCoinOutline16 className={css.navIcon} size={16} />
  // The fork's own Skills settings page, which shares the rail with a
  // marketplace skill manager; the skill glyph keeps the two rows apart.
  if (id === 'skills') return <IconSkillOutlineRegular className={css.navIcon} size={16} />
  if (id === 'agent-presets') return <IconAgentPresetOutlineRegular className={css.navIcon} size={16} />
  if (id === 'plugins') return <IconPersonalizationOutlineRegular className={css.navIcon} size={16} />
  return <IconSettingsOutlineRegular className={css.navIcon} size={16} />
}

type PanelProps = {
  rows: readonly SettingsSectionRow[]
  renderSlot: SettingsMenuRootComponentProps['renderSlot']
  activeId: string | undefined
  /** Provider row the shell was asked to reveal in the active section. */
  focusProvider: string | undefined
  onSelect: (id: string) => void
  onClose: () => void
}

/**
 * The modal layer: full-viewport mask + centered panel. Close paths: the
 * header button, a mask click, and document-level Escape (mounted only while
 * open, so the listener lifetime is the panel's).
 */
function SettingsPanel({ rows, renderSlot, activeId, focusProvider, onSelect, onClose }: PanelProps) {
  // Entries can unmount underneath the requested id, so the render-time
  // projection falls back to the first row when the id is gone.
  const active = rows.find(r => r.id === activeId)?.id ?? rows[0]?.id
  const titleId = useId()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown) }
  }, [onClose])

  // Baseline focus management: entering the dialog lands on the close button.
  const closeButton = useRef<HTMLButtonElement | null>(null)
  useEffect(() => { closeButton.current?.focus() }, [])

  return (
    <div className={css.overlay} role="presentation">
      <div className={css.mask} aria-hidden="true" onClick={onClose} />
      <div className={css.panel} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <nav className={css.nav}>
          <div className={css.navTitle} id={titleId}>{renderSlot('settings.header', {})}</div>
          <div className={css.navList}>
            {rows.map(row => (
              <button
                key={row.id}
                type="button"
                className={clsx(css.navCell, row.id === active && css.active)}
                aria-current={row.id === active ? 'true' : undefined}
                onClick={() => { onSelect(row.id) }}
              >
                {navIcon(row.id)}
                <span className={css.navLabel}>{row.label}</span>
              </button>
            ))}
          </div>
        </nav>
        <div className={css.content}>
          <div className={css.header}>
            <div className={css.actions}>{renderSlot('settings.action', {})}</div>
            <button ref={closeButton} type="button" className={css.close} onClick={onClose}>
              <IconCloseOutlineRegular size={14} />
              <span className={css.hiddenLabel}>{renderSlot('settings.close', {})}</span>
            </button>
          </div>
          <div className={css.options}>
            {renderSlot(
              'settings.section',
              {
                close: onClose,
                ...focusProvider === undefined ? {} : { focusProvider },
              },
              { only: active },
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Render the settings trigger, its hover menu, and the settings panel.
 * @param props - composed slot props (shell-contract.ts).
 * @returns the settings menu element tree.
 */
export function SettingsMenuRoot(props: SettingsMenuRootComponentProps) {
  const {
    useSections, useOnboardingSteps, useTheme, useAccount, useSessions,
    renderSlot, setTheme, signIn, logout, refreshAccount, openEnterpriseCertification, checkForUpdates, openAbout,
    aboutAvailable, updatesAvailable,
    openDesktopPlugins, desktopPluginsAvailable, desktopPluginsUsable, quitApp, quitAvailable, t,
    useStore, actions,
  } = props
  const [menuOpen, setMenuOpen] = useState(false)
  // The menu re-reads provider facts on each open so a certification completed
  // in the system browser shows its new state without reloading the page.
  const menuWasOpen = useRef(false)
  useEffect(() => {
    if (menuOpen && !menuWasOpen.current) refreshAccount()
    menuWasOpen.current = menuOpen
  }, [menuOpen, refreshAccount])
  const [pointsRechargeOpen, setPointsRechargeOpen] = useState(false)
  const [completedOnboarding, setCompletedOnboarding] = useState<ReadonlySet<string>>(() => new Set())
  // Dialog visibility, the active section, and the row a deep link asked to
  // reveal live in the declared store: a surface outside the rail opens the
  // same dialog through `ctx.settingsMenu`.
  const { dialogOpen, activeId, focusProvider } = useStore(state => state)
  const close = actions.close
  const closePointsRecharge = useCallback(() => { setPointsRechargeOpen(false) }, [])
  // The wallet card requests the purchase modal and dismisses the menu itself
  // (the `close` contract above), so this stays a pure visibility write: the
  // modal lives outside the popover and keeps rendering after the menu unmounts.
  const openPointsRecharge = useCallback(() => { setPointsRechargeOpen(true) }, [])
  const openSection = useCallback((id: string) => { actions.openSection(id) }, [actions])

  const rows = useSections(s => s)
  const theme = useTheme(s => s)
  const account = useAccount(s => s)
  const onboardingSteps = useOnboardingSteps(s => s)
  const closeMenu = useCallback(() => { setMenuOpen(false) }, [])
  const onboardingActive = useSessions((state) => {
    if (state.phase !== 'ready') return false
    if (state.current === undefined) return true
    return Object.values(state.byId).some(session => session.id === state.current && session.blank)
  })
  const onboardingStep = onboardingActive
    ? onboardingSteps.find(step => !completedOnboarding.has(step.id))
    : undefined

  useEffect(() => {
    if (onboardingActive) return
    setCompletedOnboarding(new Set())
  }, [onboardingActive])

  const completeOnboardingStep = useCallback((id: string) => {
    setCompletedOnboarding((previous) => {
      if (previous.has(id)) return previous
      return new Set([...previous, id])
    })
  }, [])

  // The account group carries the sign-in row while a provider advertises one
  // and the membership/points rows a signed-in provider publishes; the
  // anonymous default renders the settings/feature group directly. The
  // command list is the product menu: settings, appearance/About under the
  // support family, and the desktop shell group — no cloud-console
  // administration rows, no help/feedback rows, and no persona row (see the
  // header note: their seats stay declared, their entries do not ship).
  const items = useMemo<readonly SubmenuEntry[]>(() => {
    const entries: SubmenuEntry[] = []
    if (account.signedIn && account.username !== undefined) {
      const organizationLabel = account.organizationName ?? account.organizationId
      const seats = account.accountKind === 'enterprise' ? account.enterpriseSeats : undefined
      const assignment = seats?.assignment
      const pool = seats?.pool
      const seatCompactLabel = seats === undefined
        ? undefined
        : seats.ownSeatKnown
          ? t(assignment === undefined ? 'seat.compact.unassigned' : 'seat.compact.assigned')
          : t('seat.compact.unknown')
      const seatDetails: string[] = []
      if (assignment !== undefined) {
        const assignmentDetail = [
          t('seat.number', { no: String(assignment.seatNo) }),
          t(seatStateKey(assignment.state)),
          ...assignment.primarySource === undefined ? [] : [t(seatSourceKey(assignment.primarySource))],
        ]
        seatDetails.push(assignmentDetail.join(' · '))
      }
      if (pool !== undefined) seatDetails.push(seatPoolSummary(pool, t))
      if (pool?.planName !== undefined) seatDetails.push(`${t('account.seatPlan')} · ${pool.planName}`)
      const seatDetailLabel = seatDetails.join('\n')
      entries.push({
        type: 'block',
        id: 'account-identity',
        node: (
          <div className={css.accountIdentity} data-account-kind={account.accountKind}>
            <div className={css.accountIdentityRow}>
              <span className={css.accountUsername}>{account.username}</span>
              {account.accountKind !== undefined && (
                <span
                  className={clsx(
                    css.accountKindBadge,
                    account.accountKind === 'enterprise' && css.accountKindEnterprise,
                  )}
                >
                  {t(account.accountKind === 'enterprise' ? 'account.kind.enterprise' : 'account.kind.personal')}
                </span>
              )}
            </div>
            {account.accountKind === 'enterprise' && (
              <div className={css.enterpriseIdentityRow}>
                {organizationLabel !== undefined && (
                  <span className={css.enterpriseName} title={organizationLabel}>{organizationLabel}</span>
                )}
                <span
                  className={clsx(
                    css.enterpriseStatus,
                    verificationToneClass(account.enterpriseVerificationStatus),
                  )}
                  data-verification-status={account.enterpriseVerificationStatus ?? 'unknown'}
                >
                  {t(verificationLabelKey(account.enterpriseVerificationStatus))}
                </span>
              </div>
            )}
            {account.accountKind === 'enterprise' && seats !== undefined && (
              <div
                className={css.enterpriseSeatRow}
                data-seat-allocation={seats.ownSeatKnown ? (assignment === undefined ? 'unassigned' : 'assigned') : 'unknown'}
              >
                {seatDetailLabel.length > 0
                  ? (
                    <Tooltip
                      label={seatDetailLabel}
                      side="bottom"
                      delayMs={200}
                      maxWidth={260}
                      openOnClick
                      portal
                    >
                      <button type="button" className={css.enterpriseSeatBadge}>
                        <IconInfoOutlineRegular size={12} className={css.enterpriseSeatIcon} />
                        <span>{seatCompactLabel}</span>
                      </button>
                    </Tooltip>
                  )
                  : (
                    <span className={css.enterpriseSeatBadge}>
                      <IconInfoOutlineRegular size={12} className={css.enterpriseSeatIcon} />
                      <span>{seatCompactLabel}</span>
                    </span>
                  )}
              </div>
            )}
          </div>
        ),
      })
    }
    // The account card sits directly under the identity row, above every
    // command: in this fork the sidebar cost trigger is hidden by default, so
    // opening the gear is where "what did I spend today" gets answered. The
    // block is a slot outlet, not a row — it joins the list's flex column
    // without becoming selectable, and its content opens the dashboard through
    // `close` (the card dismisses the menu it was drawn in).
    entries.push({
      type: 'block',
      id: 'account-usage',
      node: renderSlot('settings.menu.account', { close: closeMenu }),
    })
    // The wallet card sits immediately after the usage card: the same account
    // group answers "what did I spend" and "what do I have left". Its upgrade
    // action leaves for the Token Plan surface through the same `close`
    // contract; its top-up action closes the menu through `close` too and then
    // asks the shell for the purchase modal, which is why the seat carries
    // `openPointsRecharge` on top of `close`. Absent without the token-plan
    // feature mounted.
    entries.push({
      type: 'block',
      id: 'account-plan',
      node: renderSlot('settings.menu.plan', { close: closeMenu, openPointsRecharge }),
    })
    // An enterprise session that is not certified yet gets the SDKWork
    // certification entry: clicking it opens the platform's hosted
    // enterprise-certification page in the system browser.
    if (
      account.signedIn
      && account.accountKind === 'enterprise'
      && account.enterpriseVerificationStatus !== 'verified'
      && account.enterpriseCertificationAvailable === true
    ) {
      entries.push({
        id: 'enterprise-certification',
        label: t('menu.enterpriseCertification'),
        icon: <IconShieldOutlineRegular size={16} />,
      })
    }
    if (!account.signedIn && account.signInAvailable === true) {
      entries.push({ id: 'sign-in', label: t('menu.signIn'), icon: <IconUserOutlineRegular size={14} /> })
    }
    if (account.membership !== undefined) {
      entries.push({ id: 'membership', label: account.membership, icon: <IconCrownOutline16 size={16} /> })
    }
    if (account.points !== undefined) {
      entries.push({ id: 'points', label: t('menu.points'), icon: <IconCoinOutline16 size={16} /> })
    }
    if (entries.length > 0) entries.push({ type: 'separator', id: 'account-separator' })
    // Settings stays a flat destination. Upstream's account/platform and
    // business/deployment families are omitted because all their children are
    // hidden console administration rows; only the non-empty preference family
    // is adopted below.
    entries.push({ id: 'settings', label: t('menu.settings'), icon: <IconSettingsOutlineRegular size={14} /> })
    // 偏好与支持: appearance and, when mounted, About. Help and feedback stay
    // absent in this fork, so neither is rebuilt merely to fill the family.
    // The appearance choices are a third level under this family, which the
    // flyout opens on hover the same way it opens any other child.
    const support: MenuEntry[] = [
      {
        id: 'appearance',
        label: t('menu.appearance'),
        icon: <IconLightOutlineRegular size={16} />,
        submenu: [
          {
            id: 'light',
            label: t('menu.appearance.light'),
            icon: theme.preference === 'light'
              ? <><IconLightOutlineRegular size={16} /><IconCheckOutlineRegular className={css.check} size={14} /></>
              : <IconLightOutlineRegular size={16} />,
          },
          {
            id: 'dark',
            label: t('menu.appearance.dark'),
            icon: theme.preference === 'dark'
              ? <><IconDarkOutlineRegular size={16} /><IconCheckOutlineRegular className={css.check} size={14} /></>
              : <IconDarkOutlineRegular size={16} />,
          },
          {
            id: 'system',
            label: t('menu.appearance.system'),
            icon: theme.preference === 'system'
              ? <><IconFollowsystemOutlineRegular size={16} /><IconCheckOutlineRegular className={css.check} size={14} /></>
              : <IconFollowsystemOutlineRegular size={16} />,
          },
        ],
      },
    ]
    // The desktop application menu's About command in the web surface: the row
    // opens the same About dialog ui-sdkwork-about seats on the shell overlay
    // layer, so the settings page and the app menu share one design. Absent
    // without the plugin.
    if (aboutAvailable) {
      support.push({ id: 'about', label: t('menu.about'), icon: <IconInfoOutlineRegular size={16} /> })
    }
    entries.push({ id: 'support', label: t('menu.support'), icon: <IconQuestionOutlineRegular size={16} />, submenu: support })
    // The desktop shell group: the entries the native application menu owned
    // before the shell dropped its menu bar (Windows/Linux). Each row is
    // gated on its bridge face, so web compositions render neither the rows
    // nor the group separator. They stay flat: the group is short, and the
    // updater and quit are one-click commands rather than destinations.
    if (updatesAvailable || desktopPluginsAvailable || quitAvailable) {
      entries.push({ type: 'separator', id: 'desktop-separator' })
    }
    if (desktopPluginsAvailable) {
      entries.push({
        id: 'desktop-plugins',
        label: desktopPluginsUsable ? t('menu.desktopPlugins') : t('menu.desktopPlugins.packagedOnly'),
        icon: <IconPersonalizationOutlineRegular className={css.navIcon} size={16} />,
        disabled: !desktopPluginsUsable,
      })
    }
    if (updatesAvailable) {
      entries.push({ id: 'check-updates', label: t('menu.checkUpdates'), icon: <IconRefreshOutlineRegular size={14} /> })
    }
    if (quitAvailable) {
      entries.push({ id: 'quit-app', label: t('menu.quitApp'), icon: <IconPowerOutline14 size={14} /> })
    }
    return entries
  }, [
    account.membership, account.points, account.signInAvailable, account.signedIn, account.username,
    account.accountKind, account.organizationId, account.organizationName,
    account.enterpriseVerificationStatus, account.enterpriseCertificationAvailable, account.enterpriseSeats,
    aboutAvailable, theme.preference, t, renderSlot, closeMenu, openPointsRecharge, openEnterpriseCertification,
    updatesAvailable, desktopPluginsAvailable, desktopPluginsUsable, quitAvailable,
  ])

  const footer = useMemo<readonly MenuEntry[]>(() => [
    {
      id: 'logout',
      label: t('menu.logout'),
      icon: <IconLogoutOutline14 size={14} />,
      danger: true,
      disabled: !account.signedIn,
    },
  ], [account.signedIn, t])

  const onSelect = useCallback((id: string) => {
    setMenuOpen(false)
    if (id === 'settings') {
      actions.open()
    } else if (id === 'light' || id === 'dark' || id === 'system') {
      setTheme(id)
    } else if (id === 'about') {
      openAbout()
    } else if (id === 'check-updates') {
      checkForUpdates()
    } else if (id === 'desktop-plugins') {
      openDesktopPlugins()
    } else if (id === 'quit-app') {
      quitApp()
    } else if (id === 'enterprise-certification') {
      openEnterpriseCertification()
    } else if (id === 'sign-in') {
      signIn()
    } else if (id === 'logout') {
      logout()
    }
  }, [setTheme, signIn, logout, openEnterpriseCertification, checkForUpdates, openAbout, openDesktopPlugins, quitApp, actions])

  return (
    <>
      {/* The appearance row carries a submenu, so this menu renders through the
          fork's submenu-capable one: upstream `Menu`'s nested card closes on
          the first pointer drift and is not clamped to the viewport. */}
      <SubmenuMenu
        open={menuOpen}
        side="right"
        portal
        closeOnPointerLeave
        anchor={(
          <button
            type="button"
            className={css.trigger}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onPointerEnter={() => { setMenuOpen(true) }}
            onFocus={() => { setMenuOpen(true) }}
            onClick={() => { setMenuOpen(true) }}
          >
            {renderSlot('settings.trigger', {})}
          </button>
        )}
        items={items}
        footer={footer}
        selectedIds={[theme.preference]}
        onSelect={onSelect}
        onClose={closeMenu}
        // The card's own width stays with the shell stylesheet; only the
        // family cards a row opens get a fixed narrow width, so a card holding
        // two short destinations is not as wide as the account card above it.
        submenuWidth={MENU_FLYOUT_WIDTH}
        listClassName={css.menuPanel}
      />
      {/* The points purchase modal is the wallet card's own wider surface: the
          card closes the menu and asks for it, and it lives here so a settled
          payment order keeps rendering after the popover is gone. Render it
          ahead of the settings panel so the panel, when both are open, stays
          the last-mounted dialog. */}
      {renderSlot('settings.pointsRecharge', { open: pointsRechargeOpen, onClose: closePointsRecharge })}
      {dialogOpen && (
        <SettingsPanel
          rows={rows}
          renderSlot={renderSlot}
          activeId={activeId}
          focusProvider={focusProvider}
          onSelect={actions.select}
          onClose={close}
        />
      )}
      {/* Dialog chrome and `#root` inert ownership live inside each step's
          visible branch. A step still deciding (private facts loading)
          renders null, so nothing paints or blocks while it decides. */}
      {onboardingStep !== undefined && renderSlot('settings.onboarding', {
        stepId: onboardingStep.id,
        complete: () => { completeOnboardingStep(onboardingStep.id) },
        openSection,
      }, { only: onboardingStep.id })}
    </>
  )
}
