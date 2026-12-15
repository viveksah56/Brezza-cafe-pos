import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../data/repositories/auth_repository.dart';

class PinLoginPage extends ConsumerStatefulWidget {
  const PinLoginPage({super.key});

  @override
  ConsumerState<PinLoginPage> createState() => _PinLoginPageState();
}

class _PinLoginPageState extends ConsumerState<PinLoginPage> {
  final _userSlugCtrl = TextEditingController(text: 'cashier-main');
  final _deviceSlugCtrl = TextEditingController(text: 'pos-counter-1');
  String _pin = '';
  bool _submitting = false;

  @override
  void dispose() {
    _userSlugCtrl.dispose();
    _deviceSlugCtrl.dispose();
    super.dispose();
  }

  void _append(String d) {
    if (_pin.length < 4) setState(() => _pin += d);
  }

  void _backspace() {
    if (_pin.isNotEmpty) setState(() => _pin = _pin.substring(0, _pin.length - 1));
  }

  Future<void> _submitPin() async {
    if (_pin.length != 4 || _submitting) return;
    setState(() => _submitting = true);
    try {
      await ref.read(authRepositoryProvider).pinLogin(
            userSlug: _userSlugCtrl.text.trim(),
            deviceSlug: _deviceSlugCtrl.text.trim(),
            pin: _pin,
          );
      if (!mounted) return;
      context.go('/pos');
    } catch (err) {
      if (!mounted) return;
      setState(() => _pin = '');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('PIN unlock failed: $err')),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Staff PIN Unlock'),
        actions: [
          TextButton(
            onPressed: () => context.go('/login'),
            child: const Text('Email Login'),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(AppSpacing.xl),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.xl),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text('Enter 4-digit Staff PIN', style: tt.titleLarge),
                      const SizedBox(height: AppSpacing.md),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _userSlugCtrl,
                              decoration: const InputDecoration(
                                labelText: 'Staff Slug',
                                isDense: true,
                              ),
                            ),
                          ),
                          const SizedBox(width: AppSpacing.sm),
                          Expanded(
                            child: TextField(
                              controller: _deviceSlugCtrl,
                              decoration: const InputDecoration(
                                labelText: 'Terminal Slug',
                                isDense: true,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.lg),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(
                          4,
                          (i) => Container(
                            margin: const EdgeInsets.symmetric(horizontal: 8),
                            width: 18,
                            height: 18,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: i < _pin.length
                                  ? Theme.of(context).colorScheme.primary
                                  : Theme.of(context).colorScheme.outlineVariant,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.xl),
                      Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        alignment: WrapAlignment.center,
                        children: [
                          for (final d in ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'])
                            SizedBox(
                              width: 80,
                              height: 56,
                              child: OutlinedButton(
                                onPressed: () => _append(d),
                                child: Text(d, style: tt.titleLarge),
                              ),
                            ),
                          SizedBox(
                            width: 80,
                            height: 56,
                            child: OutlinedButton(
                              onPressed: _backspace,
                              child: const Icon(Icons.backspace_outlined),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.xl),
                      SizedBox(
                        width: double.infinity,
                        child: AppButton(
                          label: _submitting ? 'Unlocking...' : 'Clock In & Open Shift',
                          icon: Icons.lock_open_rounded,
                          isPosPrimary: true,
                          onPressed: _pin.length == 4 && !_submitting ? _submitPin : null,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
