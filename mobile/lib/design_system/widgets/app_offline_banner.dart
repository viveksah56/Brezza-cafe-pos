import 'package:material_ui/material_ui.dart';
import '../theme/app_theme_extension.dart';
import '../tokens/app_spacing.dart';

class AppOfflineBanner extends StatelessWidget {
  const AppOfflineBanner({
    super.key,
    required this.message,
    required this.pendingCount,
    this.onRetrySync,
  });

  final String message;
  final int pendingCount;
  final VoidCallback? onRetrySync;

  @override
  Widget build(BuildContext context) {
    final ext = context.brezza;
    return MaterialBanner(
      backgroundColor: ext.warningBg,
      leading: Icon(Icons.cloud_off, color: ext.warningFg),
      content: Text(
        '$message ($pendingCount pending)',
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: ext.warningFg),
      ),
      actions: [
        if (onRetrySync != null)
          TextButton(
            onPressed: onRetrySync,
            child: Text('Sync', style: TextStyle(color: ext.warningFg)),
          ),
      ],
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg, vertical: AppSpacing.sm),
    );
  }
}
