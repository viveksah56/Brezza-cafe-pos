import 'package:material_ui/material_ui.dart';
import '../theme/app_theme_extension.dart';
import '../tokens/app_radius.dart';
import '../tokens/app_sizes.dart';

enum AppButtonVariant { primary, secondary, accent, outline, text, destructive }

class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.icon,
    this.variant = AppButtonVariant.primary,
    this.isLoading = false,
    this.isPosPrimary = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final AppButtonVariant variant;
  final bool isLoading;
  final bool isPosPrimary;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final ext = context.brezza;
    final minHeight = isPosPrimary ? AppSizes.posButtonHeight : AppSizes.buttonHeight;
    final effectivePressed = isLoading ? null : onPressed;

    final child = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (isLoading)
          const SizedBox(
            width: 18,
            height: 18,
            child: CircularProgressIndicator(strokeWidth: 2),
          )
        else if (icon != null)
          Icon(icon, size: AppSizes.iconStandard),
        if (isLoading || icon != null) const SizedBox(width: 8),
        Flexible(
          child: Text(
            label,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );

    if (variant == AppButtonVariant.outline) {
      return OutlinedButton(
        onPressed: effectivePressed,
        style: OutlinedButton.styleFrom(minimumSize: Size(0, minHeight)),
        child: child,
      );
    }
    if (variant == AppButtonVariant.text) {
      return TextButton(
        onPressed: effectivePressed,
        style: TextButton.styleFrom(minimumSize: Size(0, minHeight)),
        child: child,
      );
    }

    final (bg, fg) = switch (variant) {
      AppButtonVariant.primary => (cs.primary, cs.onPrimary),
      AppButtonVariant.secondary => (cs.secondary, cs.onSecondary),
      AppButtonVariant.accent => (ext.accentSolid, ext.onAccentSolid),
      AppButtonVariant.destructive => (cs.error, cs.onError),
      _ => (cs.primary, cs.onPrimary),
    };

    return FilledButton(
      onPressed: effectivePressed,
      style: FilledButton.styleFrom(
        minimumSize: Size(0, minHeight),
        backgroundColor: bg,
        foregroundColor: fg,
        disabledBackgroundColor: ext.disabledBg,
        disabledForegroundColor: ext.disabledFg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
        ),
      ),
      child: child,
    );
  }
}
