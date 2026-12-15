import 'package:flutter/widgets.dart';

enum AppBreakpoint { compact, medium, expanded, large }

abstract final class AppBreakpoints {
  static AppBreakpoint of(double width) {
    if (width < 600) return AppBreakpoint.compact;
    if (width < 840) return AppBreakpoint.medium;
    if (width < 1200) return AppBreakpoint.expanded;
    return AppBreakpoint.large;
  }

  static bool isTabletOrLarger(double width) => width >= 600;
}

class AppResponsiveLayout extends StatelessWidget {
  const AppResponsiveLayout({
    super.key,
    required this.compact,
    this.medium,
    this.expanded,
  });

  final WidgetBuilder compact;
  final WidgetBuilder? medium;
  final WidgetBuilder? expanded;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final bp = AppBreakpoints.of(constraints.maxWidth);
        if (bp == AppBreakpoint.expanded || bp == AppBreakpoint.large) {
          return (expanded ?? medium ?? compact)(context);
        }
        if (bp == AppBreakpoint.medium) {
          return (medium ?? compact)(context);
        }
        return compact(context);
      },
    );
  }
}
