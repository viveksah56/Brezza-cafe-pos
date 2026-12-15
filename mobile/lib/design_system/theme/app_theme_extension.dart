import 'package:material_ui/material_ui.dart';
import '../tokens/app_colors.dart';

class BrezzaThemeExtension extends ThemeExtension<BrezzaThemeExtension> {
  const BrezzaThemeExtension({
    required this.brandTeal,
    required this.brandAmber,
    required this.brandCream,
    required this.canvasBackground,
    required this.borderSubtle,
    required this.mutedSurface,
    required this.primaryPressed,
    required this.primaryActive,
    required this.accentSolid,
    required this.onAccentSolid,
    required this.accentSurface,
    required this.accentForeground,
    required this.successFg,
    required this.successBg,
    required this.warningFg,
    required this.warningBg,
    required this.errorFg,
    required this.errorBg,
    required this.infoFg,
    required this.infoBg,
    required this.disabledBg,
    required this.disabledFg,
    required this.chartPalette,
  });

  final Color brandTeal;
  final Color brandAmber;
  final Color brandCream;
  final Color canvasBackground;
  final Color borderSubtle;
  final Color mutedSurface;
  final Color primaryPressed;
  final Color primaryActive;
  final Color accentSolid;
  final Color onAccentSolid;
  final Color accentSurface;
  final Color accentForeground;
  final Color successFg;
  final Color successBg;
  final Color warningFg;
  final Color warningBg;
  final Color errorFg;
  final Color errorBg;
  final Color infoFg;
  final Color infoBg;
  final Color disabledBg;
  final Color disabledFg;
  final List<Color> chartPalette;

  static const light = BrezzaThemeExtension(
    brandTeal: AppColors.brandTeal,
    brandAmber: AppColors.brandAmber,
    brandCream: AppColors.brandCream,
    canvasBackground: AppColors.lightBackground,
    borderSubtle: AppColors.lightBorderSubtle,
    mutedSurface: AppColors.lightMutedSurface,
    primaryPressed: AppColors.lightPrimaryPressed,
    primaryActive: AppColors.lightPrimaryActive,
    accentSolid: AppColors.lightAccentSolid,
    onAccentSolid: AppColors.lightOnAccentSolid,
    accentSurface: AppColors.lightAccentSurface,
    accentForeground: AppColors.lightAccentForeground,
    successFg: AppColors.lightSuccessFg,
    successBg: AppColors.lightSuccessBg,
    warningFg: AppColors.lightWarningFg,
    warningBg: AppColors.lightWarningBg,
    errorFg: AppColors.lightErrorFg,
    errorBg: AppColors.lightErrorBg,
    infoFg: AppColors.lightInfoFg,
    infoBg: AppColors.lightInfoBg,
    disabledBg: AppColors.lightDisabledBg,
    disabledFg: AppColors.lightDisabledFg,
    chartPalette: AppColors.lightChart,
  );

  static const dark = BrezzaThemeExtension(
    brandTeal: AppColors.brandTeal,
    brandAmber: AppColors.brandAmber,
    brandCream: AppColors.brandCream,
    canvasBackground: AppColors.darkBackground,
    borderSubtle: AppColors.darkBorderSubtle,
    mutedSurface: AppColors.darkMutedSurface,
    primaryPressed: AppColors.darkPrimaryPressed,
    primaryActive: AppColors.darkPrimaryActive,
    accentSolid: AppColors.darkAccentSolid,
    onAccentSolid: AppColors.darkOnAccentSolid,
    accentSurface: AppColors.darkAccentSurface,
    accentForeground: AppColors.darkAccentForeground,
    successFg: AppColors.darkSuccessFg,
    successBg: AppColors.darkSuccessBg,
    warningFg: AppColors.darkWarningFg,
    warningBg: AppColors.darkWarningBg,
    errorFg: AppColors.darkErrorFg,
    errorBg: AppColors.darkErrorBg,
    infoFg: AppColors.darkInfoFg,
    infoBg: AppColors.darkInfoBg,
    disabledBg: AppColors.darkDisabledBg,
    disabledFg: AppColors.darkDisabledFg,
    chartPalette: AppColors.darkChart,
  );

  @override
  BrezzaThemeExtension copyWith({
    Color? brandTeal,
    Color? brandAmber,
    Color? brandCream,
    Color? canvasBackground,
    Color? borderSubtle,
    Color? mutedSurface,
    Color? primaryPressed,
    Color? primaryActive,
    Color? accentSolid,
    Color? onAccentSolid,
    Color? accentSurface,
    Color? accentForeground,
    Color? successFg,
    Color? successBg,
    Color? warningFg,
    Color? warningBg,
    Color? errorFg,
    Color? errorBg,
    Color? infoFg,
    Color? infoBg,
    Color? disabledBg,
    Color? disabledFg,
    List<Color>? chartPalette,
  }) {
    return BrezzaThemeExtension(
      brandTeal: brandTeal ?? this.brandTeal,
      brandAmber: brandAmber ?? this.brandAmber,
      brandCream: brandCream ?? this.brandCream,
      canvasBackground: canvasBackground ?? this.canvasBackground,
      borderSubtle: borderSubtle ?? this.borderSubtle,
      mutedSurface: mutedSurface ?? this.mutedSurface,
      primaryPressed: primaryPressed ?? this.primaryPressed,
      primaryActive: primaryActive ?? this.primaryActive,
      accentSolid: accentSolid ?? this.accentSolid,
      onAccentSolid: onAccentSolid ?? this.onAccentSolid,
      accentSurface: accentSurface ?? this.accentSurface,
      accentForeground: accentForeground ?? this.accentForeground,
      successFg: successFg ?? this.successFg,
      successBg: successBg ?? this.successBg,
      warningFg: warningFg ?? this.warningFg,
      warningBg: warningBg ?? this.warningBg,
      errorFg: errorFg ?? this.errorFg,
      errorBg: errorBg ?? this.errorBg,
      infoFg: infoFg ?? this.infoFg,
      infoBg: infoBg ?? this.infoBg,
      disabledBg: disabledBg ?? this.disabledBg,
      disabledFg: disabledFg ?? this.disabledFg,
      chartPalette: chartPalette ?? this.chartPalette,
    );
  }

  @override
  BrezzaThemeExtension lerp(covariant ThemeExtension<BrezzaThemeExtension>? other, double t) {
    if (other is! BrezzaThemeExtension) return this;
    return BrezzaThemeExtension(
      brandTeal: Color.lerp(brandTeal, other.brandTeal, t)!,
      brandAmber: Color.lerp(brandAmber, other.brandAmber, t)!,
      brandCream: Color.lerp(brandCream, other.brandCream, t)!,
      canvasBackground: Color.lerp(canvasBackground, other.canvasBackground, t)!,
      borderSubtle: Color.lerp(borderSubtle, other.borderSubtle, t)!,
      mutedSurface: Color.lerp(mutedSurface, other.mutedSurface, t)!,
      primaryPressed: Color.lerp(primaryPressed, other.primaryPressed, t)!,
      primaryActive: Color.lerp(primaryActive, other.primaryActive, t)!,
      accentSolid: Color.lerp(accentSolid, other.accentSolid, t)!,
      onAccentSolid: Color.lerp(onAccentSolid, other.onAccentSolid, t)!,
      accentSurface: Color.lerp(accentSurface, other.accentSurface, t)!,
      accentForeground: Color.lerp(accentForeground, other.accentForeground, t)!,
      successFg: Color.lerp(successFg, other.successFg, t)!,
      successBg: Color.lerp(successBg, other.successBg, t)!,
      warningFg: Color.lerp(warningFg, other.warningFg, t)!,
      warningBg: Color.lerp(warningBg, other.warningBg, t)!,
      errorFg: Color.lerp(errorFg, other.errorFg, t)!,
      errorBg: Color.lerp(errorBg, other.errorBg, t)!,
      infoFg: Color.lerp(infoFg, other.infoFg, t)!,
      infoBg: Color.lerp(infoBg, other.infoBg, t)!,
      disabledBg: Color.lerp(disabledBg, other.disabledBg, t)!,
      disabledFg: Color.lerp(disabledFg, other.disabledFg, t)!,
      chartPalette: t < 0.5 ? chartPalette : other.chartPalette,
    );
  }
}

extension BrezzaThemeContext on BuildContext {
  BrezzaThemeExtension get brezza =>
      Theme.of(this).extension<BrezzaThemeExtension>() ?? BrezzaThemeExtension.light;
}
