import 'package:material_ui/material_ui.dart';

/// Official immutable Brezza POS color tokens aligned with web globals.css & DESIGN.md.
abstract final class AppColors {
  // Immutable Brand Colors
  static const brandTeal = Color(0xFF007A87);
  static const brandAmber = Color(0xFFE06A3B);
  static const brandCream = Color(0xFFFDFBF7);

  // Light Theme Tokens
  static const lightBackground = Color(0xFFFDFBF7);
  static const lightSurface = Color(0xFFFFFFFF);
  static const lightText = Color(0xFF21150F);
  static const lightPrimary = Color(0xFF00515B);
  static const lightOnPrimary = Color(0xFFFFFFFF);
  static const lightPrimaryPressed = Color(0xFF003C44);
  static const lightPrimaryActive = Color(0xFF002E35);
  static const lightSecondary = Color(0xFFE5F4F4);
  static const lightOnSecondary = Color(0xFF00515B);
  static const lightSecondaryPressed = Color(0xFFD2E9E9);
  static const lightAccentSurface = Color(0xFFFFF7F1);
  static const lightAccentForeground = Color(0xFF87300E);
  static const lightAccentSolid = Color(0xFF923611);
  static const lightOnAccentSolid = Color(0xFFFFFFFF);
  static const lightAccentPressed = Color(0xFF70270C);
  static const lightMutedSurface = Color(0xFFF3F4F2);
  static const lightTextSecondary = Color(0xFF435357);
  static const lightBorderSubtle = Color(0xFFDCE5E3);
  static const lightInputBorder = Color(0xFF435357);
  static const lightFocus = Color(0xFF00515B);
  static const lightDisabledBg = Color(0xFFE5E8E6);
  static const lightDisabledFg = Color(0xFF354448);
  static const lightSidebar = Color(0xFF00515B);

  // Dark Theme Tokens
  static const darkBackground = Color(0xFF101C1E);
  static const darkSurface = Color(0xFF19282B);
  static const darkSidebar = Color(0xFF142326);
  static const darkText = Color(0xFFFDFBF7);
  static const darkPrimary = Color(0xFF85E0E7);
  static const darkOnPrimary = Color(0xFF102326);
  static const darkPrimaryPressed = Color(0xFFA3EEF2);
  static const darkPrimaryActive = Color(0xFFBDF7F9);
  static const darkSecondary = Color(0xFF173B40);
  static const darkOnSecondary = Color(0xFFA3EEF2);
  static const darkAccentSurface = Color(0xFF3A241C);
  static const darkAccentForeground = Color(0xFFFFB28F);
  static const darkAccentSolid = Color(0xFFFFB28F);
  static const darkOnAccentSolid = Color(0xFF30180F);
  static const darkMutedSurface = Color(0xFF223438);
  static const darkTextSecondary = Color(0xFFC4D3D4);
  static const darkBorderSubtle = Color(0xFF304447);
  static const darkInputBorder = Color(0xFF84999B);
  static const darkFocus = Color(0xFF85E0E7);
  static const darkDisabledBg = Color(0xFF223438);
  static const darkDisabledFg = Color(0xFF95A8AA);

  // Semantic Status Tokens (Light / Dark)
  static const lightSuccessFg = Color(0xFF14532D);
  static const lightSuccessBg = Color(0xFFF0FDF4);
  static const darkSuccessFg = Color(0xFFA7F3C1);
  static const darkSuccessBg = Color(0xFF183326);

  static const lightWarningFg = Color(0xFF713F12);
  static const lightWarningBg = Color(0xFFFFFBEB);
  static const darkWarningFg = Color(0xFFFFE0A0);
  static const darkWarningBg = Color(0xFF382C18);

  static const lightErrorFg = Color(0xFF991B1B);
  static const lightErrorBg = Color(0xFFFEF2F2);
  static const darkErrorFg = Color(0xFFFFB9B9);
  static const darkErrorBg = Color(0xFF3C2025);

  static const lightInfoFg = Color(0xFF1E40AF);
  static const lightInfoBg = Color(0xFFEFF6FF);
  static const darkInfoFg = Color(0xFFBBD6FF);
  static const darkInfoBg = Color(0xFF202F49);

  // Chart Series Colors
  static const lightChart = [
    Color(0xFF00515B),
    Color(0xFF923611),
    Color(0xFF14532D),
    Color(0xFF713F12),
    Color(0xFF1E40AF),
  ];

  static const darkChart = [
    Color(0xFF85E0E7),
    Color(0xFFFFB28F),
    Color(0xFFA7F3C1),
    Color(0xFFFFE0A0),
    Color(0xFFBBD6FF),
  ];
}
