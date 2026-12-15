import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/enums/app_enums.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_status_badge.dart';

class WelcomeOnboardingPage extends StatefulWidget {
  const WelcomeOnboardingPage({super.key});

  @override
  State<WelcomeOnboardingPage> createState() => _WelcomeOnboardingPageState();
}

class _WelcomeOnboardingPageState extends State<WelcomeOnboardingPage> {
  int _step = 0;
  SubscriptionPlanTier _selectedPlan = SubscriptionPlanTier.growth;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final tt = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Café Setup'),
        actions: [
          TextButton(
            onPressed: () => context.go('/login'),
            child: const Text('Sign in'),
          ),
        ],
      ),
      body: SafeArea(
        child: Stepper(
          currentStep: _step,
          onStepContinue: () {
            if (_step < 3) {
              setState(() => _step++);
            } else {
              context.go('/owner');
            }
          },
          onStepCancel: _step > 0 ? () => setState(() => _step--) : null,
          steps: [
            Step(
              title: const Text('Welcome to Brezza'),
              isActive: _step >= 0,
              content: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SvgPicture.asset(
                    isDark
                        ? 'assets/branding/logo-horizontal-dark.svg'
                        : 'assets/branding/logo-horizontal-light.svg',
                    height: 32,
                  ),
                  const SizedBox(height: AppSpacing.md),
                  Text(
                    'Offline-first Nepal café POS, Fonepay QR reconciliation, and IRD-ready VAT billing.',
                    style: tt.bodyMedium,
                  ),
                ],
              ),
            ),
            Step(
              title: const Text('Business & Outlet Info'),
              isActive: _step >= 1,
              content: const Column(
                children: [
                  TextField(decoration: InputDecoration(labelText: 'Café Legal Name')),
                  SizedBox(height: AppSpacing.md),
                  TextField(decoration: InputDecoration(labelText: 'PAN / VAT Number')),
                  SizedBox(height: AppSpacing.md),
                  TextField(decoration: InputDecoration(labelText: 'Primary Outlet (e.g. Thamel, Kathmandu)')),
                ],
              ),
            ),
            Step(
              title: const Text('Choose Plan'),
              isActive: _step >= 2,
              content: RadioGroup<SubscriptionPlanTier>(
                groupValue: _selectedPlan,
                onChanged: (v) {
                  if (v != null) setState(() => _selectedPlan = v);
                },
                child: Column(
                  children: [
                    for (final plan in SubscriptionPlanTier.values)
                      RadioListTile<SubscriptionPlanTier>(
                        value: plan,
                        title: Text(plan.label),
                        subtitle: Text(plan.priceLabel),
                      ),
                  ],
                ),
              ),
            ),
            Step(
              title: const Text('Setup Complete'),
              isActive: _step >= 3,
              content: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const AppStatusBadge(label: 'Ready for Service', kind: AppStatusKind.success),
                  const SizedBox(height: AppSpacing.md),
                  AppButton(
                    label: 'Launch Owner Workspace',
                    isPosPrimary: true,
                    onPressed: () => context.go('/owner'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
