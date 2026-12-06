import { createRootRoute, createRoute, lazyRouteComponent, redirect, isRedirect } from '@tanstack/react-router';
import { RouteErrorFallback } from '@/components/error-boundary';
import { NotFoundPage } from '@/app/not-found-page';
import { RootRouteComponent } from '@/routes/__root';
import { APP_BRAND_NAME, APP_BRAND_TAGLINE_AR } from '@/lib/brand';
import type { AppPermission } from '@/features/auth/permissions';
import { assertSessionPermission } from '@/features/auth/route-guards';
import { isPathAvailableInEdition } from '@/lib/product-edition';

const includesAllProductSurfaces = import.meta.env.MODE !== 'property-operations';

const rootRoute = createRootRoute({ component: RootRouteComponent, errorComponent: RouteErrorFallback, notFoundComponent: NotFoundPage });
const authRoute = createRoute({ getParentRoute: () => rootRoute, id: 'auth', beforeLoad: async () => { const { getCurrentSession } = await import('@/services/auth-service'); const session = await getCurrentSession(); if (session) throw redirect({ to: '/dashboard' }); }, component: lazyRouteComponent(() => import('@/routes/_auth'), 'AuthRouteComponent') });
const protectedRoute = createRoute({ getParentRoute: () => rootRoute, id: 'protected', beforeLoad: async ({ location }) => { const { getCurrentSession } = await import('@/services/auth-service'); if (!await getCurrentSession()) throw redirect({ to: '/login' }); if (!isPathAvailableInEdition(location.pathname)) throw redirect({ to: '/dashboard' }); }, component: lazyRouteComponent(() => import('@/routes/_protected'), 'ProtectedRouteComponent') });
const requirePermission = (permission: AppPermission) => async () => { const { getCurrentSession } = await import('@/services/auth-service'); try { const session = await getCurrentSession(); if (!session) throw redirect({ to: '/login' }); await assertSessionPermission(session, permission); } catch (err) { if (isRedirect(err)) throw err; throw redirect({ to: '/login' }); } };
const requireAnyPermission = (...permissions: AppPermission[]) => async () => { const { getCurrentSession } = await import('@/services/auth-service'); try { const session = await getCurrentSession(); if (!session) throw redirect({ to: '/login' }); let lastError: unknown = null; for (const permission of permissions) { try { await assertSessionPermission(session, permission); return; } catch (error) { lastError = error; } } throw lastError ?? new Error('Permission denied'); } catch (err) { if (isRedirect(err)) throw err; throw redirect({ to: '/login' }); } };

const loginRoute = createRoute({ getParentRoute: () => authRoute, path: '/login', component: lazyRouteComponent(() => import('@/routes/_auth.login'), 'LoginRouteComponent'), staticData: { title: 'تسجيل الدخول' } });
const forgotPasswordRoute = createRoute({ getParentRoute: () => authRoute, path: '/forgot-password', component: lazyRouteComponent(() => import('@/features/auth/password-recovery-page'), 'ForgotPasswordPage'), staticData: { title: 'استعادة كلمة المرور' } });
const resetPasswordRoute = createRoute({ getParentRoute: () => rootRoute, path: '/reset-password', component: lazyRouteComponent(() => import('@/features/auth/password-recovery-page'), 'ResetPasswordPage'), staticData: { title: 'تعيين كلمة مرور جديدة' } });
const inviteAcceptRoute = createRoute({ getParentRoute: () => rootRoute, path: '/invite/$token', component: lazyRouteComponent(() => import('@/features/auth/invite-accept-page'), 'InviteAcceptPage'), staticData: { title: 'قبول دعوة الموظف' } });
const dashboardRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/dashboard', component: lazyRouteComponent(() => import('@/features/dashboard/dashboard-page'), 'DashboardPage'), staticData: { title: 'اليوم' } });
const propertiesRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/properties', component: lazyRouteComponent(() => import('@/features/properties/properties-list-page'), 'PropertiesListPage'), staticData: { title: 'العقارات' } });
const propertyNewRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/properties/new', beforeLoad: requirePermission('properties.create'), component: lazyRouteComponent(() => import('@/features/properties/property-form-page'), 'PropertyFormPage'), staticData: { title: 'إضافة عقار' } });
const propertyDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/properties/$propertyId', component: lazyRouteComponent(() => import('@/features/properties/property-detail-page'), 'PropertyDetailPage'), staticData: { title: 'تفاصيل العقار' } });
const propertyIndexRoute = createRoute({ getParentRoute: () => propertyDetailRoute, path: '/', component: lazyRouteComponent(() => import('@/features/properties/overview/property-overview-page'), 'PropertyOverview'), staticData: { title: 'نظرة عامة على العقار' } });
const propertyUnitsRoute = createRoute({ getParentRoute: () => propertyDetailRoute, path: '/units', component: lazyRouteComponent(() => import('@/features/properties/property-detail-page'), 'PropertyUnitsPage'), staticData: { title: 'وحدات العقار' } });
const propertyUnitDetailRoute = createRoute({ getParentRoute: () => propertyDetailRoute, path: '/units/$unitId', component: lazyRouteComponent(() => import('@/features/properties/units/property-unit-detail-page'), 'PropertyUnitDetailPage'), staticData: { title: 'تفاصيل الوحدة بالعقار' } });
const propertyEditRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/properties/$propertyId/edit', beforeLoad: requirePermission('properties.edit'), component: lazyRouteComponent(() => import('@/features/properties/property-form-page'), 'PropertyFormPage'), staticData: { title: 'تعديل عقار' } });
const landsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/lands', beforeLoad: requirePermission('lands.view'), component: lazyRouteComponent(() => import('@/features/lands/lands-page'), 'LandsWorkspace'), staticData: { title: 'الأراضي' } });
const landDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/lands/$landId', beforeLoad: requirePermission('lands.view'), component: lazyRouteComponent(() => import('@/features/lands/land-detail-route'), 'LandDetailRouteComponent'), staticData: { title: 'ملف الأرض' } });
const ownersRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/owners', beforeLoad: requirePermission('owners.hub.view'), component: lazyRouteComponent(() => import('@/features/owners/OwnersPage'), 'OwnersWorkspace'), staticData: { title: 'الملاك' } });
const ownerDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/owners/$ownerId', beforeLoad: requirePermission('owners.detail.view'), component: lazyRouteComponent(() => import('@/features/owners/owner-detail-page'), 'OwnerDetailPage'), staticData: { title: 'ملف المالك' } });
const ownerEditRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/owners/$ownerId/edit', beforeLoad: requirePermission('owners.hub.view'), component: lazyRouteComponent(() => import('@/features/owners/owner-edit-route'), 'OwnerEditRouteComponent'), staticData: { title: 'تعديل مالك' } });
const tenantsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/tenants', component: lazyRouteComponent(() => import('@/features/tenants/TenantsPage'), 'TenantsWorkspace'), staticData: { title: 'المستأجرون' } });
const tenantDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/tenants/$tenantId', component: lazyRouteComponent(() => import('@/features/tenants/components/TenantPreviewDialog'), 'TenantDetailPage'), staticData: { title: 'ملف المستأجر' } });
const peopleRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/people', component: lazyRouteComponent(() => import('@/features/people/people-list-page'), 'PeopleListPage'), staticData: { title: 'الأشخاص' } });
const leadsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/leads', beforeLoad: requirePermission('leads.view'), component: lazyRouteComponent(() => import('@/features/leads/leads-page'), 'LeadsPage'), staticData: { title: 'العملاء المحتملون' } });
const communicationRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/communication', beforeLoad: requirePermission('communication.view'), component: lazyRouteComponent(() => import('@/features/communication/communication-page'), 'CommunicationPage'), staticData: { title: 'التواصل' } });
const personDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/people/$personId', component: lazyRouteComponent(() => import('@/features/people/components/PersonDossier'), 'PersonDetailPage'), staticData: { title: 'ملف الشخص' } });
const personNewRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/people/new', beforeLoad: requirePermission('contracts.create'), component: lazyRouteComponent(() => import('@/features/people/person-new-route'), 'PersonNewRouteComponent'), staticData: { title: 'إضافة شخص' } });
const personEditRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/people/$personId/edit', beforeLoad: requirePermission('contracts.edit'), component: lazyRouteComponent(() => import('@/features/people/person-edit-route'), 'PersonEditRouteComponent'), staticData: { title: 'تعديل شخص' } });

const relationshipLegacy: Record<string, string> = { people: '/people', tenants: '/tenants', leads: '/leads', communication: '/communication' };
const contractsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/contracts', beforeLoad: ({ search }) => { const query = search as Record<string, unknown>; const key = typeof query.section === 'string' ? query.section : typeof query.view === 'string' ? query.view : typeof query.workspace === 'string' ? query.workspace : ''; const target = relationshipLegacy[key]; if (target) throw redirect({ to: target, search: {} }); }, component: lazyRouteComponent(() => import('@/features/contracts/ContractsListPage'), 'ContractsWorkspace'), staticData: { title: 'العقود' } });
const contractNewRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/contracts/new', beforeLoad: requirePermission('contracts.create'), component: lazyRouteComponent(() => import('@/features/contracts/ContractFormPage'), 'ContractFormPage'), staticData: { title: 'إنشاء عقد' } });
const contractDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/contracts/$contractId', component: lazyRouteComponent(() => import('@/features/contracts/pages/ContractDetailPage'), 'ContractDetailPage'), staticData: { title: 'تفاصيل العقد' } });
const contractEditRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/contracts/$contractId/edit', beforeLoad: requirePermission('contracts.edit'), component: lazyRouteComponent(() => import('@/features/contracts/ContractFormPage'), 'ContractFormPage'), staticData: { title: 'تعديل عقد' } });
const financialsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/financials', component: lazyRouteComponent(() => import('@/features/finance/FinancePage'), 'FinancePage'), staticData: { title: 'المال' } });
const commissionsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/commissions', beforeLoad: requirePermission('commissions.view'), component: lazyRouteComponent(() => import('@/features/commissions/commissions-page'), 'CommissionsWorkspace'), staticData: { title: 'العمولات' } });
const receiptsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/receipts', beforeLoad: ({ search }) => { const id = (search as Record<string, unknown>).receiptId; if (typeof id === 'string' && id !== '') return; throw redirect({ to: '/financials', search: (previous: Record<string, unknown>) => ({ ...previous, ...(search as Record<string, unknown>), section: 'collections', view: 'receipts' }) }); }, component: lazyRouteComponent(() => import('@/features/financials/receipts/receipts-page'), 'ReceiptsWorkspace'), staticData: { title: 'الإيصالات' } });
const reportsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/reports', beforeLoad: async ({ search }) => { await requirePermission('financial.reports.view')(); const { buildReportProductSearch, resolveLegacyReportLocation } = await import('@/features/reports/report-route'); const destination = resolveLegacyReportLocation(search as Record<string, unknown>); if (!destination) return; throw redirect({ to: '/reports/$reportId', params: { reportId: destination.product.id }, search: buildReportProductSearch(search as Record<string, unknown>, destination.target) }); }, component: lazyRouteComponent(() => import('@/features/reports/reports-page'), 'ReportsPage'), staticData: { title: 'المحاسبة والتقارير' } });
const reportProductRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/reports/$reportId', beforeLoad: async ({ params, search }) => { await requirePermission('financial.reports.view')(); const { buildReportProductSearch, resolveLegacyProductTarget } = await import('@/features/reports/report-route'); const { getReportProduct, getReportProductTarget } = await import('@/features/reports/report-products'); const product = getReportProduct(params.reportId); if (!product) return; const routeSearch = search as Record<string, unknown>; const hasRetiredKey = 'target' in routeSearch || 'section' in routeSearch || 'workspace' in routeSearch || 'report' in routeSearch; const requestedTarget = 'target' in routeSearch ? routeSearch.target : routeSearch.view; const legacyTarget = resolveLegacyProductTarget(product, requestedTarget); if (!hasRetiredKey && !legacyTarget) return; const target = legacyTarget ?? getReportProductTarget(product, requestedTarget); throw redirect({ to: '/reports/$reportId', params: { reportId: product.id }, search: buildReportProductSearch(routeSearch, target) }); }, component: lazyRouteComponent(() => import('@/features/reports/premium/report-product-page'), 'ReportProductPage'), staticData: { title: 'تقرير' } });
const aiAssistantRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/ai-assistant', component: lazyRouteComponent(() => import('@/features/ai-assistant/ai-assistant-page'), 'AiAssistantPage'), staticData: { title: 'المساعد الذكي' } });
const helpSupportRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/help', component: lazyRouteComponent(() => import('@/features/help-support/help-support-page'), 'HelpSupportPage'), staticData: { title: 'المساعدة والدعم' } });
const adminSupportRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/admin-support', beforeLoad: requirePermission('support.operations.view'), component: lazyRouteComponent(() => import('@/features/admin-support/admin-support-page'), 'AdminSupportOperationsPage'), staticData: { title: 'عمليات الدعم والتحقيق' } });

const operationLegacy: Record<string, string> = { service_providers: '/service-providers', utilities: '/utilities', documents_vault: '/documents-vault' };
const maintenanceRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/maintenance', beforeLoad: async ({ search }) => { const query = search as Record<string, unknown>; const key = typeof query.section === 'string' ? query.section : typeof query.view === 'string' ? query.view : ''; const target = operationLegacy[key]; if (target) throw redirect({ to: target, search: {} }); await requirePermission('maintenance.view')(); }, component: lazyRouteComponent(() => import('@/features/maintenance/components/maintenance-workspace'), 'MaintenanceWorkspace'), staticData: { title: 'الصيانة' } });
const serviceProvidersRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/service-providers', beforeLoad: requirePermission('service_providers.view'), component: lazyRouteComponent(() => import('@/features/service-providers/service-providers-page'), 'ServiceProvidersPage'), staticData: { title: 'مزودو الخدمات' } });
const serviceProviderNewRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/service-providers/new', beforeLoad: requirePermission('service_providers.write'), component: lazyRouteComponent(() => import('@/features/service-providers/service-provider-new-route'), 'ServiceProviderNewRouteComponent'), staticData: { title: 'إضافة مزود خدمة' } });
const serviceProviderDetailRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/service-providers/$providerId', beforeLoad: requirePermission('service_providers.view'), component: lazyRouteComponent(() => import('@/features/service-providers/service-provider-detail-page'), 'ServiceProviderDetailPage'), staticData: { title: 'ملف مزود الخدمة' } });
const serviceProviderEditRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/service-providers/$providerId/edit', beforeLoad: requirePermission('service_providers.write'), component: lazyRouteComponent(() => import('@/features/service-providers/service-provider-edit-route'), 'ServiceProviderEditRouteComponent'), staticData: { title: 'تعديل مزود الخدمة' } });
const utilitiesRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/utilities', component: lazyRouteComponent(() => import('@/features/utilities/components/utilities-workspace'), 'UtilitiesWorkspace'), staticData: { title: 'المرافق والعدادات' } });
const documentsVaultRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/documents-vault', component: lazyRouteComponent(() => import('@/features/documents-vault/components/documents-vault-workspace'), 'DocumentsVaultWorkspace'), staticData: { title: 'المستندات التشغيلية' } });

const governanceLegacy: Record<string, string> = { company: '/settings/company', 'users-permissions': '/settings/users-permissions', 'cost-centers': '/settings/cost-centers', automation: '/settings/automation', 'system-settings': '/settings/system', 'audit-log': '/settings/audit-log', 'data-integrity': '/settings/data-integrity', security: '/settings/security' };
const settingsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings', beforeLoad: ({ search }) => { const query = search as Record<string, unknown>; const key = typeof query.section === 'string' ? query.section : 'company'; const target = governanceLegacy[key] ?? '/settings/company'; throw redirect({ to: target, search: typeof query.companySection === 'string' ? { companySection: query.companySection } : {} }); }, component: () => null, staticData: { title: 'الإعدادات' } });
const companySettingsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/company', beforeLoad: requirePermission('company.settings.manage'), component: lazyRouteComponent(() => import('@/features/settings/settings-page'), 'SettingsWorkspace'), staticData: { title: 'إعدادات الشركة' } });
const userRolesRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/users-permissions', beforeLoad: requireAnyPermission('users.manage', 'permission_requests.review'), component: lazyRouteComponent(() => import('@/features/settings/components/UserRolesWorkspace'), 'UserRolesWorkspace'), staticData: { title: 'المستخدمون والصلاحيات' } });
const costCentersRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/cost-centers', beforeLoad: requirePermission('cost_centers.manage'), component: lazyRouteComponent(() => import('@/features/settings/cost-centers-settings-section'), 'CostCentersSettingsSection'), staticData: { title: 'مراكز التكلفة' } });
const automationRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/automation', beforeLoad: requirePermission('automation.view'), component: lazyRouteComponent(() => import('@/features/automation/components/automation-workspace'), 'AutomationWorkspace'), staticData: { title: 'الأتمتة' } });
const systemSettingsRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/system', beforeLoad: requirePermission('system.view'), component: lazyRouteComponent(() => import('@/features/system/system-page'), 'SystemWorkspace'), staticData: { title: 'إعدادات النظام' } });
const auditLogRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/audit-log', beforeLoad: requirePermission('audit.view'), component: lazyRouteComponent(() => import('@/features/audit/audit-log-page'), 'AuditLogWorkspace'), staticData: { title: 'سجل التدقيق' } });
const dataIntegrityRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/data-integrity', beforeLoad: requirePermission('integrity.view'), component: lazyRouteComponent(() => import('@/features/system/data-integrity-page'), 'DataIntegrityWorkspace'), staticData: { title: 'سلامة البيانات' } });
const securityRoute = createRoute({ getParentRoute: () => protectedRoute, path: '/settings/security', beforeLoad: requirePermission('auth.password.change'), component: lazyRouteComponent(() => import('@/features/auth/change-password-page'), 'ChangePasswordWorkspace'), staticData: { title: 'الأمان' } });

const landingRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: lazyRouteComponent(() => import('@/routes/landing'), 'LandingRouteComponent'), staticData: { title: `${APP_BRAND_NAME} — ${APP_BRAND_TAGLINE_AR}` } });
const tenantPortalRoute = createRoute({ getParentRoute: () => rootRoute, path: '/tenant-portal', beforeLoad: () => { if (!isPathAvailableInEdition('/tenant-portal')) throw redirect({ to: '/' }); }, component: lazyRouteComponent(() => import('@/features/tenant-portal/tenant-portal-page'), 'TenantPortalPage'), staticData: { title: 'بوابة المستأجر' } });
const ownerPortalRoute = createRoute({ getParentRoute: () => rootRoute, path: '/owner-portal', beforeLoad: () => { if (!isPathAvailableInEdition('/owner-portal')) throw redirect({ to: '/' }); }, component: lazyRouteComponent(() => import('@/features/owner-portal/owner-portal-page'), 'OwnerPortalPage'), staticData: { title: 'بوابة مالك العقار' } });
const privacyRoute = createRoute({ getParentRoute: () => rootRoute, path: '/privacy', component: lazyRouteComponent(() => import('@/routes/privacy'), 'PrivacyRouteComponent'), staticData: { title: 'سياسة الخصوصية' } });
const termsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/terms', component: lazyRouteComponent(() => import('@/routes/terms'), 'TermsRouteComponent'), staticData: { title: 'شروط الاستخدام' } });
const publicSupportRoute = createRoute({ getParentRoute: () => rootRoute, path: '/support', component: lazyRouteComponent(() => import('@/features/help-support/public-support-page'), 'PublicSupportPage'), staticData: { title: 'الدعم والتواصل' } });
const designSystemRoute = createRoute({ getParentRoute: () => rootRoute, path: '/dev/design-system', beforeLoad: () => { if (!import.meta.env.DEV) throw redirect({ to: '/' }); }, component: import.meta.env.DEV ? lazyRouteComponent(() => import('@/features/design-system/design-system-showcase'), 'DesignSystemShowcase') : () => null, staticData: { title: 'MALEK Design System' } });

export const routeTree = rootRoute.addChildren([
  authRoute.addChildren([loginRoute, forgotPasswordRoute]),
  resetPasswordRoute,
  inviteAcceptRoute,
  landingRoute,
  ...(includesAllProductSurfaces ? [tenantPortalRoute, ownerPortalRoute] : []),
  privacyRoute,
  termsRoute,
  publicSupportRoute,
  designSystemRoute,
  protectedRoute.addChildren([
    dashboardRoute,
    propertiesRoute,
    propertyNewRoute,
    propertyDetailRoute.addChildren([propertyIndexRoute, propertyUnitsRoute, propertyUnitDetailRoute]),
    propertyEditRoute,
    ownersRoute,
    ownerDetailRoute,
    ownerEditRoute,
    tenantsRoute,
    tenantDetailRoute,
    peopleRoute,
    personDetailRoute,
    personNewRoute,
    personEditRoute,
    contractsRoute,
    contractNewRoute,
    contractDetailRoute,
    contractEditRoute,
    financialsRoute,
    commissionsRoute,
    receiptsRoute,
    reportsRoute,
    reportProductRoute,
    helpSupportRoute,
    adminSupportRoute,
    maintenanceRoute,
    serviceProvidersRoute,
    serviceProviderNewRoute,
    serviceProviderDetailRoute,
    serviceProviderEditRoute,
    utilitiesRoute,
    documentsVaultRoute,
    settingsRoute,
    companySettingsRoute,
    userRolesRoute,
    costCentersRoute,
    systemSettingsRoute,
    auditLogRoute,
    dataIntegrityRoute,
    securityRoute,
    ...(includesAllProductSurfaces
      ? [landsRoute, landDetailRoute, leadsRoute, communicationRoute, aiAssistantRoute, automationRoute]
      : []),
  ]),
]);
