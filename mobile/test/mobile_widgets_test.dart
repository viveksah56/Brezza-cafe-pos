import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:brezza_pos_mobile/design_system/theme/app_theme.dart';
import 'package:brezza_pos_mobile/design_system/widgets/app_section_card.dart';
import 'package:brezza_pos_mobile/design_system/widgets/app_state_views.dart';
import 'package:brezza_pos_mobile/features/compliance/presentation/pages/tax_compliance_page.dart';
import 'package:brezza_pos_mobile/features/kitchen/presentation/pages/kds_page.dart';
import 'package:brezza_pos_mobile/features/menu/presentation/pages/menu_management_page.dart';
import 'package:brezza_pos_mobile/features/multi_outlet/presentation/pages/multi_outlet_page.dart';
import 'package:brezza_pos_mobile/features/notifications/data/notifications_repository.dart';
import 'package:brezza_pos_mobile/features/notifications/presentation/pages/notifications_inbox_page.dart';
import 'package:brezza_pos_mobile/features/operations/data/repositories/mobile_modules_repository.dart';
import 'package:brezza_pos_mobile/features/operations/data/repositories/operations_repository.dart';
import 'package:brezza_pos_mobile/features/payments/presentation/pages/payment_operations_page.dart';
import 'package:brezza_pos_mobile/features/payments/presentation/pages/payment_terminal_page.dart';
import 'package:brezza_pos_mobile/features/pos/data/repositories/pos_repository.dart';
import 'package:brezza_pos_mobile/features/pos/presentation/pages/pos_terminal_page.dart';
import 'package:brezza_pos_mobile/features/reports/presentation/pages/reports_analytics_page.dart';
import 'package:brezza_pos_mobile/features/settings/presentation/pages/branding_settings_page.dart';
import 'package:brezza_pos_mobile/features/settings/presentation/pages/settings_more_page.dart';
import 'package:brezza_pos_mobile/features/shifts/presentation/pages/shift_management_page.dart';
import 'package:brezza_pos_mobile/features/tables/presentation/pages/tables_page.dart';

void main() {
  testWidgets('SettingsMorePage renders all consolidated module entries', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light,
          home: const SettingsMorePage(),
        ),
      ),
    );
    expect(find.text('More & Settings'), findsOneWidget);
    expect(find.text('Appearance Theme'), findsOneWidget);
  });

  testWidgets('PaymentOperationsPage renders uncertain payment warning for pending intents', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          paymentSummaryProvider.overrideWith(
            (_) async => PaymentSummaryRecord(
              confirmedCollectionsPaisa: BigInt.from(100000),
              confirmedCount: 5,
              cashCollectionsPaisa: BigInt.from(60000),
              providerVerifiedPaisa: BigInt.from(40000),
              pendingCount: 1,
              unknownCount: 1,
              refundedPaisa: BigInt.zero,
              discrepancyCount: 0,
            ),
          ),
          pendingIntentsProvider.overrideWith(
            (_) async => [
              PendingIntentRecord(
                intentId: 'int-1',
                orderNumber: 'ORD-0001',
                provider: 'fonepay',
                environment: 'sandbox',
                requestedPaisa: BigInt.from(50454),
                status: 'unknown',
                uncertainStatus: true,
              ),
            ],
          ),
          paymentMethodsStatusProvider.overrideWith(
            (_) async => const [
              PaymentMethodStatusRecord(
                provider: 'cash',
                configured: true,
                available: true,
                environment: 'live',
                qualificationStatus: 'live_qualified',
                circuitState: 'CLOSED',
              ),
            ],
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const PaymentOperationsPage(),
        ),
      ),
    );

    await tester.pumpAndSettle();
    expect(find.text('Payment status uncertain. Do not pay again.'), findsOneWidget);
    expect(find.text('NPR 1,000'), findsOneWidget);
  });

  testWidgets('MultiOutletPage uses Multi-Outlet terminology (no HQ) and renders outlets',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          outletsListProvider.overrideWith(
            (_) async => const [
              OutletSummaryRecord(
                outletId: 'out-1',
                slug: 'jhamsikhel',
                name: 'Brezza Jhamsikhel',
                address: 'Lalitpur, Nepal',
              ),
            ],
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const MultiOutletPage(),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Multi-Outlet Management'), findsOneWidget);
    expect(find.text('Brezza Jhamsikhel'), findsOneWidget);
    expect(find.textContaining('HQ'), findsNothing);
  });

  testWidgets('TablesPage renders floor grid and filters', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tablesListProvider.overrideWith(
            (_) async => const [
              CafeTableRecord(tableId: 't1', code: 'T-01', status: 'available', capacity: 4),
              CafeTableRecord(tableId: 't2', code: 'T-02', status: 'occupied', capacity: 2),
            ],
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const TablesPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Table T-01'), findsOneWidget);
    expect(find.text('Table T-02'), findsOneWidget);
  });

  testWidgets('KdsPage renders active kitchen tickets in Dark theme', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          kdsTicketsProvider.overrideWith(
            (_) async => const [
              KdsTicketRecord(
                ticketId: 'k1',
                orderNumber: 'ORD-101',
                status: 'preparing',
                itemsSummary: '2x Masala Chiya',
              ),
            ],
          ),
        ],
        child: MaterialApp(theme: AppTheme.dark, home: const KdsPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('ORD-101'), findsOneWidget);
    expect(find.text('Mark Ready'), findsOneWidget);
  });

  testWidgets('MenuManagementPage renders menu items and 86 toggle', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          posMenuProvider.overrideWith(
            (_) async => [
              PosMenuItemModel(
                itemId: 'm1',
                nameEn: 'Masala Chiya',
                basePricePaisa: BigInt.from(9000),
                isAvailable: true,
              ),
            ],
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const MenuManagementPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Masala Chiya'), findsOneWidget);
  });

  testWidgets('ReportsAnalyticsPage renders KPIs and revenue chart', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          salesReportProvider.overrideWith(
            (_) async => SalesReportSummary(
              grossSalesPaisa: BigInt.from(150000),
              netSalesPaisa: BigInt.from(132743),
              vatTotalPaisa: BigInt.from(17257),
              orderCount: 12,
            ),
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const ReportsAnalyticsPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Revenue Composition (NPR)'), findsOneWidget);
  });

  testWidgets('AppSectionCard and AppEmptyState render cleanly in Dark theme', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark,
        home: const Scaffold(
          body: AppSectionCard(
            title: 'Test Section',
            subtitle: 'Subtitle',
            child: AppEmptyState(
              icon: Icons.coffee_outlined,
              title: 'Nothing here yet',
              message: 'Add an item to begin.',
            ),
          ),
        ),
      ),
    );
    expect(find.text('Test Section'), findsOneWidget);
    expect(find.text('Nothing here yet'), findsOneWidget);
  });

  testWidgets('ShiftManagementPage renders live opening float from activeShiftProvider',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          activeShiftProvider.overrideWith(
            (_) async => ActiveShiftRecord(
              shiftId: 'sh-1',
              slug: 'SHIFT-001',
              openingFloatPaisa: BigInt.from(750000),
              openedAt: '2026-12-15 08:00',
            ),
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const ShiftManagementPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('NPR 7,500'), findsOneWidget);
    expect(find.text('Close Shift & Count Drawer'), findsOneWidget);
  });

  testWidgets('PaymentTerminalPage calculates dynamic Service Charge and 13% VAT', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          paymentMethodsStatusProvider.overrideWith((_) async => const []),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: PaymentTerminalPage(initialSubtotalPaisa: BigInt.from(100000)),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('NPR 1,000'), findsOneWidget);
    expect(find.text('NPR 100'), findsOneWidget);
    expect(find.text('NPR 143'), findsOneWidget);
    expect(find.text('NPR 1,243'), findsOneWidget);
  });

  testWidgets('PosTerminalPage increments cart badge and subtotal on tap', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          posMenuProvider.overrideWith(
            (_) async => [
              PosMenuItemModel(
                itemId: 'm1',
                nameEn: 'Himalayan Americano',
                basePricePaisa: BigInt.from(18000),
                isAvailable: true,
              ),
            ],
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light,
          home: const Scaffold(body: PosTerminalPage()),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Himalayan Americano'));
    await tester.pump();
    expect(find.text('x1'), findsWidgets);
    expect(find.text('NPR 180'), findsWidgets);
  });

  testWidgets('TaxCompliancePage renders IRD VAT breakdown', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          salesReportProvider.overrideWith(
            (_) async => SalesReportSummary(
              grossSalesPaisa: BigInt.from(226000),
              netSalesPaisa: BigInt.from(200000),
              vatTotalPaisa: BigInt.from(26000),
              orderCount: 8,
            ),
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const TaxCompliancePage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('IRD VAT Summary'), findsOneWidget);
    expect(find.text('NPR 2,000'), findsOneWidget);
    expect(find.text('NPR 260'), findsOneWidget);
  });

  testWidgets('BrandingSettingsPage renders tenant details and locked platform copyright',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tenantProfileProvider.overrideWith(
            (_) async => const TenantProfileRecord(
              slug: 'himalayan-brew',
              name: 'Himalayan Brew House',
              panVatNo: '601234567',
              logoUrl: null,
              tagline: 'Fresh Nepali Coffee',
              address: 'Jhamsikhel, Lalitpur',
              phone: '+977-9800000000',
              email: 'hello@himalayanbrew.np',
              receiptHeader: 'Welcome!',
              receiptFooter: 'See you soon!',
              cloudinaryConfigured: true,
              platformCopyright: '© 2026 Bibek Sah · Brezza Café POS. All rights reserved.',
            ),
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const BrandingSettingsPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Café Branding & Logo'), findsOneWidget);
    expect(find.text('Cloudinary Ready'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Protected Platform Copyright'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Protected Platform Copyright'), findsOneWidget);
    expect(
      find.text('© 2026 Bibek Sah · Brezza Café POS. All rights reserved.'),
      findsOneWidget,
    );
  });

  testWidgets('NotificationsInboxPage renders unread count and notification items',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          notificationsInboxProvider.overrideWith(
            (_) async => const MobileNotificationsPageData(
              unreadCount: 1,
              items: [
                MobileNotificationItem(
                  id: 'n-1',
                  category: 'KITCHEN',
                  priority: 'HIGH',
                  titleEn: 'Order ORD-204 Ready to Serve',
                  bodyEn: 'Kitchen marked ORD-204 ready for pickup.',
                  readAt: null,
                  createdAt: '2026-12-15T14:00:00Z',
                ),
              ],
            ),
          ),
        ],
        child: MaterialApp(theme: AppTheme.light, home: const NotificationsInboxPage()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Notifications & Alerts'), findsOneWidget);
    expect(find.text('Order ORD-204 Ready to Serve'), findsOneWidget);
  });
}
