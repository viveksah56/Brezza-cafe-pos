import 'package:flutter/material.dart';
import '../theme/app_text_theme.dart';
import '../theme/app_theme_extension.dart';
import '../tokens/app_spacing.dart';
import 'app_status_badge.dart';

class AppMetricCard extends StatelessWidget {
  const AppMetricCard({
    super.key,
    required this.title,
    required this.value,
    this.subtitle,
    this.badgeLabel,
    this.badgeKind = AppStatusKind.neutral,
    this.icon,
    this.onTap,
  });

  final String title;
  final String value;
  final String? subtitle;
  final String? badgeLabel;
  final AppStatusKind badgeKind;
  final IconData? icon;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final cs = Theme.of(context).colorScheme;
    final ext = context.brezza;
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  if (icon != null) ...[
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        color: cs.secondary,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: ext.borderSubtle),
                      ),
                      child: Icon(icon, size: 18, color: cs.onSecondary),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                  ],
                  Expanded(
                    child: Text(
                      title,
                      style: tt.bodyMedium?.copyWith(
                        color: cs.onSurfaceVariant,
                        fontWeight: FontWeight.w500,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (badgeLabel != null) ...[
                    const SizedBox(width: AppSpacing.xs),
                    AppStatusBadge(label: badgeLabel!, kind: badgeKind),
                  ],
                ],
              ),
              const SizedBox(height: AppSpacing.sm),
              Text(
                value,
                style: AppTextTheme.tabular(
                  tt.headlineLarge ?? const TextStyle(fontSize: 26, fontWeight: FontWeight.w700),
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              if (subtitle != null) ...[
                const SizedBox(height: AppSpacing.xs),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        subtitle!,
                        style: tt.bodySmall?.copyWith(color: cs.onSurfaceVariant),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (onTap != null)
                      Icon(Icons.arrow_forward_ios_rounded, size: 12, color: cs.onSurfaceVariant),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
