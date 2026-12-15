import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class MerchantGatewaysPage extends ConsumerStatefulWidget {
  const MerchantGatewaysPage({super.key});

  @override
  ConsumerState<MerchantGatewaysPage> createState() => _MerchantGatewaysPageState();
}

class _MerchantGatewaysPageState extends ConsumerState<MerchantGatewaysPage> {
  String _provider = 'khalti';
  String _environment = 'sandbox';
  final _aliasCtrl = TextEditingController(text: 'Khalti Sandbox');
  final _idCtrl = TextEditingController();
  final _secretCtrl = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _aliasCtrl.dispose();
    _idCtrl.dispose();
    _secretCtrl.dispose();
    super.dispose();
  }

  Future<void> _saveConfig() async {
    setState(() => _saving = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      await ref.read(mobileModulesRepositoryProvider).upsertMerchantConfig(
            provider: _provider,
            environment: _environment,
            alias: _aliasCtrl.text.trim(),
            publicMetadata: _idCtrl.text.trim().isNotEmpty
                ? {'merchantId': _idCtrl.text.trim()}
                : null,
            secrets: _secretCtrl.text.trim().isNotEmpty
                ? {'secretKey': _secretCtrl.text.trim()}
                : null,
            identifierToMask: _idCtrl.text.trim().isNotEmpty
                ? _idCtrl.text.trim()
                : _secretCtrl.text.trim(),
          );
      _secretCtrl.clear();
      ref.invalidate(merchantConfigsProvider);
      ref.invalidate(paymentMethodsStatusProvider);
      messenger.showSnackBar(
        const SnackBar(content: Text('Encrypted gateway configuration saved')),
      );
    } catch (err) {
      messenger.showSnackBar(SnackBar(content: Text('Save failed: $err')));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final configsAsync = ref.watch(merchantConfigsProvider);
    final tt = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Merchant Payment Gateways')),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Configure & Rotate Credentials', style: tt.titleLarge),
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    'Write-only AES-256-GCM encrypted storage. Secrets are never returned after save.',
                    style: tt.bodySmall,
                  ),
                  const SizedBox(height: AppSpacing.md),
                  DropdownButtonFormField<String>(
                    initialValue: _provider,
                    decoration: const InputDecoration(labelText: 'Provider'),
                    items: const [
                      DropdownMenuItem(value: 'khalti', child: Text('Khalti ePayment')),
                      DropdownMenuItem(value: 'esewa', child: Text('eSewa ePay')),
                      DropdownMenuItem(value: 'fonepay', child: Text('Fonepay QR')),
                      DropdownMenuItem(value: 'nepalpay', child: Text('NEPALPAY QR')),
                      DropdownMenuItem(value: 'manual_card', child: Text('Manual Card Terminal')),
                    ],
                    onChanged: (v) {
                      if (v != null) {
                        setState(() {
                          _provider = v;
                          _aliasCtrl.text = '${v.toUpperCase()} ${_environment == 'live' ? 'Live' : 'Sandbox'}';
                        });
                      }
                    },
                  ),
                  const SizedBox(height: AppSpacing.md),
                  DropdownButtonFormField<String>(
                    initialValue: _environment,
                    decoration: const InputDecoration(labelText: 'Environment'),
                    items: const [
                      DropdownMenuItem(value: 'sandbox', child: Text('Sandbox')),
                      DropdownMenuItem(value: 'live', child: Text('Live Production')),
                    ],
                    onChanged: (v) {
                      if (v != null) setState(() => _environment = v);
                    },
                  ),
                  const SizedBox(height: AppSpacing.md),
                  TextField(
                    controller: _aliasCtrl,
                    decoration: const InputDecoration(labelText: 'Merchant Alias'),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  TextField(
                    controller: _idCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Merchant / Product Code (Optional)',
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  TextField(
                    controller: _secretCtrl,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'Secret Key (Write-only)',
                      helperText: 'Never enter bank passwords, OTPs, card PINs, or CVV.',
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  AppButton(
                    label: _saving ? 'Encrypting & Saving...' : 'Save Encrypted Config',
                    onPressed: _saving ? null : _saveConfig,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.xl),
          Text('Configured Gateways', style: tt.titleLarge),
          const SizedBox(height: AppSpacing.sm),
          configsAsync.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Text('Unable to load configs: $e'),
            data: (configs) {
              if (configs.isEmpty) {
                return const Card(
                  child: Padding(
                    padding: EdgeInsets.all(AppSpacing.lg),
                    child: Text('No custom digital gateways configured. Cash is active.'),
                  ),
                );
              }
              return Column(
                children: configs.map((cfg) {
                  return Card(
                    margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                    child: Padding(
                      padding: const EdgeInsets.all(AppSpacing.md),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                '${cfg.provider.toUpperCase()} (${cfg.environment})',
                                style: tt.titleMedium,
                              ),
                              AppStatusBadge(
                                label: cfg.qualificationStatus,
                                kind: cfg.isActive
                                    ? AppStatusKind.success
                                    : AppStatusKind.neutral,
                              ),
                            ],
                          ),
                          const SizedBox(height: AppSpacing.xs),
                          Text(
                            '${cfg.outletId != null ? 'Outlet Override' : 'Tenant Default'} · ${cfg.alias} · v${cfg.secretVersion}',
                            style: tt.bodySmall,
                          ),
                          const SizedBox(height: AppSpacing.sm),
                          Wrap(
                            spacing: AppSpacing.sm,
                            children: [
                              OutlinedButton(
                                onPressed: () async {
                                  await ref
                                      .read(mobileModulesRepositoryProvider)
                                      .testMerchantConfig(cfg.configId);
                                  ref.invalidate(merchantConfigsProvider);
                                },
                                child: const Text('Test'),
                              ),
                              FilledButton(
                                onPressed: () async {
                                  await ref
                                      .read(mobileModulesRepositoryProvider)
                                      .activateMerchantConfig(cfg.configId, !cfg.isActive);
                                  ref.invalidate(merchantConfigsProvider);
                                },
                                child: Text(cfg.isActive ? 'Disable' : 'Activate'),
                              ),
                              if (cfg.outletId != null)
                                OutlinedButton(
                                  onPressed: () async {
                                    await ref
                                        .read(mobileModulesRepositoryProvider)
                                        .removeOutletOverride(cfg.configId);
                                    ref.invalidate(merchantConfigsProvider);
                                  },
                                  child: const Text('Restore Default'),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              );
            },
          ),
        ],
      ),
    );
  }
}
