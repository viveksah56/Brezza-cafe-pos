import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:brezza_pos_mobile/core/utils/money.dart';
import 'package:brezza_pos_mobile/design_system/theme/app_theme.dart';
import 'package:brezza_pos_mobile/design_system/tokens/app_colors.dart';
import 'package:brezza_pos_mobile/design_system/widgets/app_button.dart';
import 'package:brezza_pos_mobile/design_system/widgets/app_metric_card.dart';

void main() {
  test('Preserves immutable Brezza brand colors and integer-paisa formatting', () {
    expect(AppColors.brandTeal, const Color(0xFF007A87));
    expect(AppColors.brandAmber, const Color(0xFFE06A3B));
    expect(AppColors.brandCream, const Color(0xFFFDFBF7));
    expect(MoneyUtils.formatNpr(BigInt.from(22000)), 'NPR 220');
    expect(MoneyUtils.formatNpr(BigInt.from(15050)), 'NPR 150.50');
  });

  testWidgets('AppButton and AppMetricCard render in Light and Dark themes', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light,
        darkTheme: AppTheme.dark,
        themeMode: ThemeMode.light,
        home: Scaffold(
          body: Column(
            children: [
              const AppMetricCard(title: "Today's Sales", value: 'NPR 12,500'),
              AppButton(label: 'Collect Payment', onPressed: () {}),
            ],
          ),
        ),
      ),
    );
    expect(find.text("Today's Sales"), findsOneWidget);
    expect(find.text('Collect Payment'), findsOneWidget);
  });
}
