import 'package:material_ui/material_ui.dart';
import 'package:flutter/widget_previews.dart';
import 'core/enums/domain_enums.dart';
import 'design_system/theme/app_theme.dart';
import 'design_system/widgets/app_metric_card.dart';
import 'design_system/widgets/app_restriction_banner.dart';
import 'design_system/widgets/app_section_card.dart';
import 'design_system/widgets/app_status_badge.dart';

Widget brezzaLightWrapper(Widget child) => MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      home: Scaffold(
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Center(child: child),
        ),
      ),
    );

Widget brezzaDarkWrapper(Widget child) => MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: AppTheme.dark,
      home: Scaffold(
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Center(child: child),
        ),
      ),
    );

@Preview(
  name: 'Metric Card — Light',
  group: 'Brezza Design System',
  size: Size(360, 140),
  wrapper: brezzaLightWrapper,
)
@Preview(
  name: 'Metric Card — Dark',
  group: 'Brezza Design System',
  size: Size(360, 140),
  brightness: Brightness.dark,
  wrapper: brezzaDarkWrapper,
)
Widget appMetricCardPreview() => const AppMetricCard(
      title: "Today's Gross Sales",
      value: 'NPR 48,250.00',
      subtitle: '142 orders · +12.4% vs yesterday',
      icon: Icons.payments_outlined,
    );

@Preview(
  name: 'Status Badges — Light',
  group: 'Brezza Design System',
  size: Size(380, 96),
  wrapper: brezzaLightWrapper,
)
Widget appStatusBadgesPreview() => const Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        AppStatusBadge(label: 'Paid', kind: AppStatusKind.success),
        AppStatusBadge(label: 'Preparing', kind: AppStatusKind.warning),
        AppStatusBadge(label: 'Suspended', kind: AppStatusKind.error),
        AppStatusBadge(label: 'Queued', kind: AppStatusKind.info),
      ],
    );

@Preview(
  name: 'Restriction Banner — Commercial',
  group: 'Brezza Lifecycle',
  size: Size(400, 180),
  wrapper: brezzaLightWrapper,
)
Widget appRestrictionBannerCommercialPreview() => const AppRestrictionBanner(
      reasonCode: PublicRestrictionCode.subscriptionExpired,
      message:
          'Your workspace is in read-only mode. Renew your subscription to resume POS operations.',
      canRenewSubscription: true,
    );

@Preview(
  name: 'Section Card — Light',
  group: 'Brezza Design System',
  size: Size(400, 160),
  wrapper: brezzaLightWrapper,
)
Widget appSectionCardPreview() => const AppSectionCard(
      title: 'Thamel Flagship Branch',
      subtitle: 'Open Shift · Register #1',
      child: Text('Live POS & KDS synchronization active.'),
    );
