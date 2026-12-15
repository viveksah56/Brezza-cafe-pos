import 'package:material_ui/material_ui.dart';
import '../tokens/app_colors.dart';
import 'app_color_scheme.dart';
import 'app_text_theme.dart';
import 'app_theme_extension.dart';
import 'component_themes.dart';

abstract final class AppTheme {
  static ThemeData get light {
    const cs = AppColorSchemes.light;
    const ext = BrezzaThemeExtension.light;
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      colorScheme: cs,
      scaffoldBackgroundColor: AppColors.lightBackground,
      textTheme: AppTextTheme.build(AppColors.lightText, AppColors.lightTextSecondary),
      extensions: const [ext],
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.lightBackground,
        foregroundColor: AppColors.lightText,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.lightBorderSubtle,
        thickness: 1,
        space: 1,
      ),
      cardTheme: ComponentThemes.card(cs, ext),
      chipTheme: ComponentThemes.chip(cs, ext),
      bottomSheetTheme: ComponentThemes.bottomSheet(cs, ext),
      listTileTheme: ComponentThemes.listTile(cs),
      inputDecorationTheme: ComponentThemes.input(cs, ext),
      filledButtonTheme: ComponentThemes.filledButton(cs, ext),
      outlinedButtonTheme: ComponentThemes.outlinedButton(cs, ext),
      navigationBarTheme: ComponentThemes.navigationBar(cs, ext),
      snackBarTheme: ComponentThemes.snackBar(cs, ext),
    );
  }

  static ThemeData get dark {
    const cs = AppColorSchemes.dark;
    const ext = BrezzaThemeExtension.dark;
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: cs,
      scaffoldBackgroundColor: AppColors.darkBackground,
      textTheme: AppTextTheme.build(AppColors.darkText, AppColors.darkTextSecondary),
      extensions: const [ext],
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.darkBackground,
        foregroundColor: AppColors.darkText,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.darkBorderSubtle,
        thickness: 1,
        space: 1,
      ),
      cardTheme: ComponentThemes.card(cs, ext),
      chipTheme: ComponentThemes.chip(cs, ext),
      bottomSheetTheme: ComponentThemes.bottomSheet(cs, ext),
      listTileTheme: ComponentThemes.listTile(cs),
      inputDecorationTheme: ComponentThemes.input(cs, ext),
      filledButtonTheme: ComponentThemes.filledButton(cs, ext),
      outlinedButtonTheme: ComponentThemes.outlinedButton(cs, ext),
      navigationBarTheme: ComponentThemes.navigationBar(cs, ext),
      snackBarTheme: ComponentThemes.snackBar(cs, ext),
    );
  }
}
