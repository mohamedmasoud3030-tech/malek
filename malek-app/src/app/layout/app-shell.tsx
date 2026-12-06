import { Link, Outlet, useMatches, useRouter } from '@tanstack/react-router';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { CircleHelp, KeyRound, LogOut, Menu, Moon, Search, Settings, ShieldAlert, Sun, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { MalekBrandWordmark } from '@/components/brand/malek-wordmark';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { useMenuKeyboardNavigation } from '@/components/ui/menu-keyboard';
import { canAccessRoute, getWriteAccessState, type AuthorizationContext, type WriteAccessState } from '@/features/auth/permissions';
import { useAuth } from '@/hooks/use-auth';
import { APP_BRAND_NAME, APP_BRAND_TAGLINE_AR } from '@/lib/brand';
import { getAppLanguageState, translateSharedLabel, type SharedLabel } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/ui-store';
import { MobileFloatingControl, NavigationLinks } from './layout-navigation-view';
import { NotificationsMenu } from './notifications-menu';
import { CommandPaletteDialog } from '@/features/command-palette/command-palette-dialog';
import { useCommandPaletteStore } from '@/features/command-palette/command-palette-store';
import { AiAssistantGlobalAction } from '@/features/ai-assistant/ai-assistant-global-action';
import { isPathAvailableInEdition } from '@/lib/product-edition';
import { sanitizeSupportRoute } from '@/features/help-support/help-context';
import { FirstRunGuide } from '@/features/first-run/first-run-guide';
import { PageIntroLine } from '@/features/first-run/page-intro-line';

type AccountAccessStatus = Readonly<{
  tone: 'info' | 'warning';
  title: string;
  description: string;
  buttonLabelSuffix: string;
}>;

function getAccountAccessStatus(writeAccessState: WriteAccessState): AccountAccessStatus | null {
  if (writeAccessState === 'full') return null;

  if (writeAccessState === 'read-only') {
    return {
      tone: 'info',
      title: 'وضع العرض فقط',
      description: 'يمكنك استعراض البيانات. الإضافة، التعديل أو الاعتماد تظهر عند منح صلاحية إضافية.',
      buttonLabelSuffix: 'وضع العرض فقط',
    };
  }

  return {
    tone: 'warning',
    title: 'صلاحيات الحساب تحتاج مراجعة',
    description: 'حالة الحساب محفوظة هنا حتى تبقى الصفحات واضحة. افتح الأقسام المقفلة لإرسال طلب صلاحية للمسؤول.',
    buttonLabelSuffix: 'صلاحيات الحساب تحتاج مراجعة',
  };
}

const Brand = memo(function Brand({ expanded, showTagline }: Readonly<{ expanded: boolean; showTagline?: boolean }>) {
  return (
    <div className="flex min-w-0 flex-col gap-2" data-malek-brand-lockup data-layout="horizontal" data-sidebar-brand>
      <MalekBrandWordmark size="sidebar" />
      {showTagline && expanded ? (
        <p className="text-xs font-medium leading-tight text-sidebar-foreground/60">{APP_BRAND_TAGLINE_AR}</p>
      ) : null}
    </div>
  );
});

/**
 * MALEK header brand — M + MALEK lockup rendered as pure identity.
 *
 * On phone and tablet the header brand is identity only, NOT a hidden
 * navigation trigger. Navigation has an explicit Menu control (the bottom
 * dock on phone, a header Menu button on tablet). No surrounding tile.
 * Theme-aware colors via [data-malek-brand-wordmark] CSS.
 */
const HeaderBrandIdentity = memo(function HeaderBrandIdentity() {
  return (
    <div
      className="flex min-w-0 shrink-0 items-center"
      data-header-brand-lockup
      data-header-brand-identity
      data-header-wordmark-side
    >
      <MalekBrandWordmark size="header" />
    </div>
  );
});

/**
 * Shared chrome action geometry — one authority for the header's standalone
 * icon controls (Theme, User, Menu, Search). 44×44 touch target, ~22px glyph,
 * transparent at rest, subtle surface on hover/press/focus.
 */
/**
 * Header control — standalone icon, no visible box, 44×44 touch target.
 * Clearly visible, aligned, consistent size, not dominating.
 *
 * A thin app-shell adapter over the canonical `Button` (`variant="ghost"`,
 * `size="icon"`): it only adds the shell's rounded-xl chrome and the guarantee
 * that every header control is explicitly labelled. It never re-implements the
 * button.
 */
const HeaderControl = memo(function HeaderControl({
  label,
  children,
  ...props
}: Readonly<{
  label: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'>>) {
  const { className, ...rest } = props;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      className={cn('shrink-0 rounded-xl', className)}
      {...rest}
    >
      {children}
    </Button>
  );
});

const HeaderUserMenu = memo(function HeaderUserMenu({
  email,
  canOpenSettings,
  supportFrom,
  accessStatus,
  onLogout,
}: Readonly<{
  email?: string | null;
  canOpenSettings: boolean;
  supportFrom: string;
  accessStatus: AccountAccessStatus | null;
  onLogout: () => void | Promise<void>;
}>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuItemListRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const initial = email?.trim().charAt(0).toUpperCase() || 'M';

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  // Escape, Tab and arrow navigation are delegated to the shared menu authority so
  // this header menu behaves exactly like the canonical action menu.
  useMenuKeyboardNavigation({
    open,
    menuRef: menuItemListRef,
    triggerRef,
    onClose: () => setOpen(false),
  });

  // Menu-row layout on top of the canonical ghost `Button` — no second button.
  const itemClass = 'min-h-11 justify-start gap-3 rounded-xl px-3 text-sm font-semibold';
  const statusCardClass = accessStatus?.tone === 'warning'
    ? 'border-[hsl(var(--color-warning-text)/0.22)] bg-[hsl(var(--color-warning-bg)/0.08)] text-warning'
    : 'border-[hsl(var(--color-info-text)/0.22)] bg-[hsl(var(--color-info-bg)/0.08)] text-info';
  const statusDotClass = accessStatus?.tone === 'warning' ? 'bg-warning' : 'bg-info';

  return (
    <div ref={rootRef} className="relative grid size-11 shrink-0 place-items-center" data-header-user-menu>
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={accessStatus ? `فتح قائمة المستخدم — ${accessStatus.buttonLabelSuffix}` : 'فتح قائمة المستخدم'}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={cn('shrink-0 rounded-xl', open && 'bg-muted text-foreground')}
      >
        <UserRound className="size-[22px]" aria-hidden="true" />
        {accessStatus ? (
          <span
            data-account-status-indicator
            className={cn('absolute end-2 top-2 size-2 rounded-full ring-2 ring-card', statusDotClass)}
            aria-hidden="true"
          />
        ) : null}
      </Button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/15 backdrop-blur-[1px] md:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            id={menuId}
            data-account-menu-panel
            className="absolute end-0 top-[calc(100%+0.5rem)] z-50 w-[min(17rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-elevated"
          >
            <div className="flex items-center gap-3 border-b border-border bg-muted/60 px-3.5 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-black text-primary-foreground" aria-hidden="true">
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-muted-foreground">الحساب</p>
                <p dir="ltr" className="mt-0.5 truncate text-start text-[13px] font-semibold text-foreground">
                  {email || 'مستخدم مالك'}
                </p>
              </div>
            </div>

            {accessStatus ? (
              <div
                data-account-status-entry
                role="status"
                className={cn('m-1.5 rounded-xl border px-3 py-2.5', statusCardClass)}
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p data-account-status-title className="text-[12px] font-black leading-5">{accessStatus.title}</p>
                    <p className="mt-0.5 text-[11px] font-semibold leading-4 text-current/75">{accessStatus.description}</p>
                  </div>
                </div>
              </div>
            ) : null}

            <div
              ref={menuItemListRef}
              role="menu"
              aria-label="قائمة المستخدم"
              // tabIndex -1: the menu container must be programmatically
              // focusable (ARIA menu pattern) without joining the tab ring.
              tabIndex={-1}
              className="space-y-0.5 p-1.5"
            >
              {canOpenSettings ? (
                <Button asChild variant="ghost" fullWidth role="menuitem" className={itemClass}>
                  <Link to="/settings" onClick={() => setOpen(false)}>
                    <Settings className="size-[1.125rem] shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>إعدادات المنشأة</span>
                  </Link>
                </Button>
              ) : null}

              <Button asChild variant="ghost" fullWidth role="menuitem" className={itemClass}>
                <Link to="/settings" search={{ section: "security" }} onClick={() => setOpen(false)}>
                  <KeyRound className="size-[1.125rem] shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>تغيير كلمة المرور</span>
                </Link>
              </Button>

              <Button asChild variant="ghost" fullWidth role="menuitem" className={itemClass}>
                <Link to="/help" search={{ from: supportFrom }} onClick={() => setOpen(false)}>
                  <CircleHelp className="size-[1.125rem] shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>المساعدة والدعم</span>
                </Link>
              </Button>

              <div className="my-1 h-px bg-border" aria-hidden="true" />

              <Button
                type="button"
                variant="ghost"
                fullWidth
                role="menuitem"
                className={cn(itemClass, 'text-destructive hover:bg-destructive/8')}
                onClick={() => {
                  setOpen(false);
                  void onLogout();
                }}
              >
                <LogOut className="size-[1.125rem] shrink-0" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
});

const MobileNavigationSheet = memo(function MobileNavigationSheet({
  authorization,
  sharedLabel,
  onClose,
}: Readonly<{
  authorization: AuthorizationContext | null;
  sharedLabel: SharedLabel;
  onClose: () => void;
}>) {
  return (
    <BottomSheet
      open
      onClose={onClose}
      title="القائمة الرئيسية"
      className="max-h-[min(86dvh,52rem)] lg:hidden"
    >
      <div data-mobile-nav-sheet data-mobile-nav-bottom-sheet className="space-y-3">
        {authorization === null ? (
          <div className="rounded-xl border border-[hsl(var(--color-warning-text)/0.2)] bg-[hsl(var(--color-warning-bg)/0.07)] px-3 py-2.5">
            <p className="text-xs font-semibold text-warning">الصلاحيات غير مكتملة</p>
            <p className="mt-0.5 text-xs font-medium leading-4 text-warning/75">
              راجع مسؤول النظام لاستكمال صلاحيات الحساب.
            </p>
          </div>
        ) : null}
        <nav className="min-h-0" aria-label="القائمة الرئيسية">
          <NavigationLinks authorization={authorization} expanded sharedLabel={sharedLabel} onNavigate={onClose} />
        </nav>
      </div>
    </BottomSheet>
  );
});

export function AppShell() {
  const router = useRouter();
  const matches = useMatches();
  const { authorization, logout, user } = useAuth();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const syncStatus = useUiStore((s) => s.syncStatus);
  const setSyncStatus = useUiStore((s) => s.setSyncStatus);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const dockMenuTriggerRef = useRef<HTMLButtonElement | null>(null);

  const handleOpenNav = useCallback(() => setMobileNavOpen(true), []);
  const openSearch = useCallback(() => useCommandPaletteStore.getState().open(), []);

  // When the phone dock Menu opens the navigation sheet, the dock unmounts
  // while the sheet is open, so BottomSheet's internal focus restoration
  // cannot reach the trigger. Re-target the remounted Menu on close.
  const prevNavOpenRef = useRef(false);
  useEffect(() => {
    if (prevNavOpenRef.current && !mobileNavOpen && document.activeElement === document.body) {
      dockMenuTriggerRef.current?.focus();
    }
    prevNavOpenRef.current = mobileNavOpen;
  }, [mobileNavOpen]);
  const appLanguage = useMemo(() => getAppLanguageState(), []);
  const sharedLabel = useCallback((key: string) => translateSharedLabel(key, appLanguage.language), [appLanguage.language]);
  const writeAccessState = useMemo(() => getWriteAccessState(authorization), [authorization]);
  const supportFrom = useMemo(() => sanitizeSupportRoute(router.state?.location?.pathname ?? '/dashboard'), [router.state?.location?.pathname]);
  const canOpenSettings = useMemo(() => canAccessRoute(authorization, 'company.settings.manage'), [authorization]);
  const accountAccessStatus = useMemo(() => getAccountAccessStatus(writeAccessState), [writeAccessState]);
  const pageTitle = useMemo(() =>
    ([...matches]
      .reverse()
      .find((match) => (match.staticData as { title?: string } | undefined)?.title)
      ?.staticData as { title?: string } | undefined)?.title ?? APP_BRAND_NAME,
    [matches],
  );

  useEffect(() => {
    document.title = `${pageTitle} | ${APP_BRAND_NAME}`;
  }, [pageTitle]);

  useEffect(() => {
    const updateNetworkState = () => setSyncStatus(navigator.onLine ? 'idle' : 'offline');
    updateNetworkState();
    window.addEventListener('online', updateNetworkState);
    window.addEventListener('offline', updateNetworkState);
    return () => {
      window.removeEventListener('online', updateNetworkState);
      window.removeEventListener('offline', updateNetworkState);
    };
  }, [setSyncStatus]);

  const handleLogout = useCallback(async () => {
    await logout();
    setMobileNavOpen(false);
    toast.success(sharedLabel('logoutSuccess'));
    await router.navigate({ to: '/login' });
  }, [logout, sharedLabel, router]);

  return (
    <div
      data-app-shell
      className="min-h-screen min-h-dvh overflow-x-hidden bg-background text-foreground"
    >
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:end-4 focus:top-4 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
      >
        {sharedLabel('skipToContent')}
      </a>

      {mobileNavOpen ? (
        <MobileNavigationSheet
          authorization={authorization}
          sharedLabel={sharedLabel}
          onClose={() => setMobileNavOpen(false)}
        />
      ) : null}

      <aside
        data-sidebar
        className="fixed inset-y-0 start-0 z-30 hidden w-[14rem] overflow-hidden border-e border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex lg:flex-col"
      >
        <div className="flex min-h-[4.5rem] items-center border-b border-sidebar-border/60 px-5 py-4">
          <Brand expanded />
        </div>
        <nav className="sidebar-scroll flex-1 overflow-y-auto p-3 pb-6">
          <NavigationLinks authorization={authorization} expanded sharedLabel={sharedLabel} />
        </nav>
      </aside>

      <div className="min-w-0 w-full lg:ps-[14rem]">
        <header
          data-app-shell-header
          className="sticky top-0 z-20 border-b border-border bg-card pt-[env(safe-area-inset-top,0px)]"
        >
          <div className="mx-auto flex min-h-[var(--app-header-height)] w-full max-w-[110rem] items-center justify-between gap-2 px-3 py-1 sm:px-4">
            <div className="z-10 flex min-w-0 shrink-0 items-center gap-1" data-header-brand-side data-header-wordmark-side>
              {/* Tablet (768–1023): explicit Menu control — no hidden logo trigger. */}
              <HeaderControl
                label="فتح القائمة"
                title="القائمة الرئيسية"
                onClick={handleOpenNav}
                aria-haspopup="dialog"
                aria-expanded={mobileNavOpen}
                data-header-menu-button
                className="hidden md:inline-flex lg:hidden"
              >
                <Menu className="size-[22px]" aria-hidden="true" />
              </HeaderControl>
              {/* Phone + tablet: brand identity (desktop holds it in the sidebar). */}
              <div className="lg:hidden">
                <HeaderBrandIdentity />
              </div>
            </div>

            <div className="z-10 flex shrink-0 items-center gap-0.5" data-header-utility-side data-header-right-controls>
              {/* Tablet + desktop: explicit global search. Desktop previously
                  hid this behind the keyboard shortcut only, so the fastest
                  way to reach any record was invisible. */}
              <HeaderControl
                label="البحث"
                title="البحث"
                onClick={openSearch}
                data-header-search-button
                className="hidden md:inline-flex"
              >
                <Search className="size-[22px]" aria-hidden="true" />
              </HeaderControl>
              {/* Desktop + tablet: the priority action queue and event feed
                  live in the bell. Phones use the floating dock instead. */}
              <div className="hidden md:inline-flex">
                <NotificationsMenu authorization={authorization} sharedLabel={sharedLabel} chrome="header" />
              </div>
              <div data-header-ai-assistant-slot className="hidden md:inline-flex" />
              <HeaderControl
                label={sharedLabel('toggleTheme')}
                title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                data-header-theme-toggle
              >
                {theme === 'dark' ? (
                  <Sun className="size-[22px]" aria-hidden="true" />
                ) : (
                  <Moon className="size-[22px]" aria-hidden="true" />
                )}
              </HeaderControl>

              <HeaderUserMenu
                email={user?.email}
                canOpenSettings={canOpenSettings}
                supportFrom={supportFrom}
                accessStatus={accountAccessStatus}
                onLogout={handleLogout}
              />
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="min-w-0 overflow-x-hidden outline-none">
          {syncStatus === 'offline' ? (
            <div
              data-global-offline-notice
              role="status"
              aria-live="polite"
              className="mx-3 mt-3 flex items-center gap-2 rounded-xl border border-[hsl(var(--color-warning-text)/0.22)] bg-[hsl(var(--color-warning-bg)/0.09)] px-3.5 py-2.5 text-warning sm:mx-4"
            >
              <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0 sm:flex sm:items-baseline sm:gap-2">
                <p className="text-[13px] font-bold">لا يوجد اتصال بالشبكة</p>
                <p className="mt-0.5 text-[12px] leading-4 text-warning/80 sm:mt-0">قد يفشل الحفظ والتحديث حتى يعود الاتصال.</p>
              </div>
            </div>
          ) : null}
          <PageIntroLine />
          <FirstRunGuide />
          <Outlet />
        </main>
      </div>

      <MobileFloatingControl
        menuRef={dockMenuTriggerRef}
        onMenu={handleOpenNav}
        drawerOpen={mobileNavOpen}
      />
      {isPathAvailableInEdition('/ai-assistant') ? <AiAssistantGlobalAction showTrigger={false} showHeaderTrigger /> : null}
      <CommandPaletteDialog />
    </div>
  );
}
