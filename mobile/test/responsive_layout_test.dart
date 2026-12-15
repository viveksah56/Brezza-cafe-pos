import 'package:brezza_pos_mobile/design_system/theme/app_theme.dart';
import 'package:brezza_pos_mobile/features/dashboard/data/repositories/dashboard_repository.dart';
import 'package:brezza_pos_mobile/features/dashboard/presentation/pages/owner_dashboard_page.dart';
import 'package:brezza_pos_mobile/features/operations/data/repositories/operations_repository.dart';
import 'package:brezza_pos_mobile/features/tables/presentation/pages/tables_page.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final viewports = <String, Size>{
    'small-phone-320x568': const Size(320, 568),
    'phone-390x844': const Size(390, 844),
    'tablet-portrait-768x1024': const Size(768, 1024),
    'tablet-landscape-1024x768': const Size(1024, 768),
  };

  for (final entry in viewports.entries) {
    testWidgets('OwnerDashboardPage renders with zero RenderFlex overflow at ${entry.key} (1.3x text scale)',
        (tester) async {
      tester.view.physicalSize = entry.value;
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            dashboardOverviewProvider.overrideWith(
              (_) async => DashboardSummary(
                todaySalesPaisa: BigInt.from(2450000),
                averageBillPaisa: BigInt.from(48500),
                expectedCashPaisa: BigInt.from(1120000),
                pendingApprovals: 2,
              ),
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: MediaQuery(
              data: MediaQueryData(
                size: entry.value,
                textScaler: const TextScaler.linear(1.3),
              ),
              child: const Scaffold(body: OwnerDashboardPage()),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Owner Overview'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('TablesPage renders with zero RenderFlex overflow at ${entry.key}', (tester) async {
      tester.view.physicalSize = entry.value;
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            tablesListProvider.overrideWith(
              (_) async => const [
                CafeTableRecord(tableId: 't1', code: 'T-01', status: 'available', capacity: 4),
                CafeTableRecord(tableId: 't2', code: 'T-02', status: 'occupied', capacity: 6),
                CafeTableRecord(tableId: 't3', code: 'T-03', status: 'reserved', capacity: 2),
              ],
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.dark,
            home: const TablesPage(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Table T-01'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
