import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:brezza_pos_mobile/app/app.dart';

void main() {
  testWidgets('Brezza app launches on Staff Sign-In screen', (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: BrezzaApp()));
    await tester.pumpAndSettle();
    expect(find.text('Staff Sign-In'), findsOneWidget);
  });
}
