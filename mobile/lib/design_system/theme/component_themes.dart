import 'package:material_ui/material_ui.dart';
import '../tokens/app_radius.dart';
import '../tokens/app_sizes.dart';
import 'app_theme_extension.dart';

abstract final class ComponentThemes {
  static CardThemeData card(ColorScheme cs, BrezzaThemeExtension ext) => CardThemeData(
        color: cs.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(color: ext.borderSubtle, width: 1),
        ),
      );

  static ChipThemeData chip(ColorScheme cs, BrezzaThemeExtension ext) => ChipThemeData(
        backgroundColor: cs.surface,
        selectedColor: cs.secondary,
        labelStyle: TextStyle(color: cs.onSurface, fontWeight: FontWeight.w500, fontSize: 13),
        secondaryLabelStyle: TextStyle(color: cs.onSecondary, fontWeight: FontWeight.w600, fontSize: 13),
        side: BorderSide(color: ext.borderSubtle),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.pill)),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      );

  static BottomSheetThemeData bottomSheet(ColorScheme cs, BrezzaThemeExtension ext) =>
      BottomSheetThemeData(
        backgroundColor: cs.surface,
        surfaceTintColor: Colors.transparent,
        showDragHandle: true,
        dragHandleColor: ext.borderSubtle,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
      );

  static ListTileThemeData listTile(ColorScheme cs) => ListTileThemeData(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        iconColor: cs.primary,
      );

  static InputDecorationTheme input(ColorScheme cs, BrezzaThemeExtension ext) =>
      InputDecorationTheme(
        filled: true,
        fillColor: cs.surface,
        constraints: const BoxConstraints(minHeight: AppSizes.inputHeight),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: BorderSide(color: cs.outline),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: BorderSide(color: cs.outline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: BorderSide(color: cs.primary, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: BorderSide(color: cs.error, width: 1.5),
        ),
      );

  static FilledButtonThemeData filledButton(ColorScheme cs, BrezzaThemeExtension ext) =>
      FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(0, AppSizes.buttonHeight),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.button),
          ),
          backgroundColor: cs.primary,
          foregroundColor: cs.onPrimary,
          disabledBackgroundColor: ext.disabledBg,
          disabledForegroundColor: ext.disabledFg,
        ),
      );

  static OutlinedButtonThemeData outlinedButton(ColorScheme cs, BrezzaThemeExtension ext) =>
      OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(0, AppSizes.buttonHeight),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.button),
          ),
          side: BorderSide(color: cs.primary),
          foregroundColor: cs.primary,
        ),
      );

  static NavigationBarThemeData navigationBar(ColorScheme cs, BrezzaThemeExtension ext) =>
      NavigationBarThemeData(
        backgroundColor: cs.surface,
        indicatorColor: cs.secondary,
        elevation: 0,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      );

  static SnackBarThemeData snackBar(ColorScheme cs, BrezzaThemeExtension ext) =>
      SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: cs.primary,
        contentTextStyle: TextStyle(color: cs.onPrimary, fontWeight: FontWeight.w500),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
        ),
      );
}
