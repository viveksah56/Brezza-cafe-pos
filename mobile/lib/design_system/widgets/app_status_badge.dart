import 'package:material_ui/material_ui.dart';
import '../theme/app_theme_extension.dart';
import '../tokens/app_radius.dart';
import '../tokens/app_spacing.dart';

enum AppStatusKind { success, warning, error, info, neutral }

class AppStatusBadge extends StatelessWidget {
  const AppStatusBadge({
    super.key,
    required this.label,
    required this.kind,
    this.icon,
  });

  final String label;
  final AppStatusKind kind;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final ext = context.brezza;
    final cs = Theme.of(context).colorScheme;
    final (fg, bg) = switch (kind) {
      AppStatusKind.success => (ext.successFg, ext.successBg),
      AppStatusKind.warning => (ext.warningFg, ext.warningBg),
      AppStatusKind.error => (ext.errorFg, ext.errorBg),
      AppStatusKind.info => (ext.infoFg, ext.infoBg),
      AppStatusKind.neutral => (cs.onSurfaceVariant, ext.mutedSurface),
    };

    return Semantics(
      label: label,
      child: Container(
        constraints: const BoxConstraints(minHeight: 24),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: AppSpacing.xs),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          border: Border.all(color: fg.withValues(alpha: 0.18), width: 1),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, size: 13, color: fg),
              const SizedBox(width: 5),
            ] else ...[
              Container(
                width: 6,
                height: 6,
                decoration: BoxDecoration(color: fg, shape: BoxShape.circle),
              ),
              const SizedBox(width: 6),
            ],
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: fg,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 0.1,
                    ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
