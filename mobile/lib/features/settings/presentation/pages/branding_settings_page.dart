import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class BrandingSettingsPage extends ConsumerStatefulWidget {
  const BrandingSettingsPage({super.key});

  @override
  ConsumerState<BrandingSettingsPage> createState() => _BrandingSettingsPageState();
}

class _BrandingSettingsPageState extends ConsumerState<BrandingSettingsPage> {
  final _nameCtrl = TextEditingController();
  final _panCtrl = TextEditingController();
  final _logoUrlCtrl = TextEditingController();
  final _taglineCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _receiptHeaderCtrl = TextEditingController();
  final _receiptFooterCtrl = TextEditingController();
  bool _hydrated = false;
  bool _saving = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _panCtrl.dispose();
    _logoUrlCtrl.dispose();
    _taglineCtrl.dispose();
    _addressCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _receiptHeaderCtrl.dispose();
    _receiptFooterCtrl.dispose();
    super.dispose();
  }

  void _hydrate(TenantProfileRecord profile) {
    if (_hydrated) return;
    _hydrated = true;
    _nameCtrl.text = profile.name;
    _panCtrl.text = profile.panVatNo ?? '';
    _logoUrlCtrl.text = profile.logoUrl ?? '';
    _taglineCtrl.text = profile.tagline ?? '';
    _addressCtrl.text = profile.address ?? '';
    _phoneCtrl.text = profile.phone ?? '';
    _emailCtrl.text = profile.email ?? '';
    _receiptHeaderCtrl.text = profile.receiptHeader ?? '';
    _receiptFooterCtrl.text = profile.receiptFooter ?? '';
  }

  Future<void> _save() async {
    if (_saving) return;
    if (_nameCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Café name is required')),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      await ref.read(mobileModulesRepositoryProvider).updateTenantBranding(
            name: _nameCtrl.text.trim(),
            panVatNo: _panCtrl.text,
            logoUrl: _logoUrlCtrl.text,
            tagline: _taglineCtrl.text,
            address: _addressCtrl.text,
            phone: _phoneCtrl.text,
            email: _emailCtrl.text,
            receiptHeader: _receiptHeaderCtrl.text,
            receiptFooter: _receiptFooterCtrl.text,
          );
      ref.invalidate(tenantProfileProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Café branding & details saved')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to save branding: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final profileAsync = ref.watch(tenantProfileProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Café Branding & Logo'),
        actions: [
          IconButton(
            tooltip: 'Refresh branding',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () {
              _hydrated = false;
              ref.invalidate(tenantProfileProvider);
            },
          ),
        ],
      ),
      body: profileAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load café branding',
          error: err,
          onRetry: () {
            _hydrated = false;
            ref.invalidate(tenantProfileProvider);
          },
        ),
        data: (profile) {
          _hydrate(profile);
          return ListView(
            padding: const EdgeInsets.all(AppSpacing.lg),
            children: [
              AppSectionCard(
                title: 'Café Logo (Cloudinary)',
                subtitle: 'Paste or sync your Cloudinary HTTPS logo URL',
                icon: Icons.image_outlined,
                trailing: AppStatusBadge(
                  label: profile.cloudinaryConfigured ? 'Cloudinary Ready' : 'Env Pending',
                  kind: profile.cloudinaryConfigured
                      ? AppStatusKind.success
                      : AppStatusKind.warning,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_logoUrlCtrl.text.trim().isNotEmpty) ...[
                      Center(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(14),
                          child: Image.network(
                            _logoUrlCtrl.text.trim(),
                            height: 84,
                            width: 84,
                            fit: BoxFit.contain,
                            errorBuilder: (_, _, _) => const Icon(
                              Icons.broken_image_outlined,
                              size: 48,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.md),
                    ],
                    TextField(
                      controller: _logoUrlCtrl,
                      keyboardType: TextInputType.url,
                      decoration: const InputDecoration(
                        labelText: 'Cloudinary Logo URL (HTTPS)',
                        hintText: 'https://res.cloudinary.com/...',
                        prefixIcon: Icon(Icons.link_rounded),
                      ),
                      onChanged: (_) => setState(() {}),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              AppSectionCard(
                title: 'Business Details & Receipts',
                subtitle: 'Shown on customer bills and outlet headers',
                icon: Icons.storefront_outlined,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    TextField(
                      controller: _nameCtrl,
                      decoration: const InputDecoration(labelText: 'Café / Business Name'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _panCtrl,
                      decoration: const InputDecoration(labelText: 'PAN / VAT Number'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _taglineCtrl,
                      decoration: const InputDecoration(labelText: 'Tagline'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _addressCtrl,
                      decoration: const InputDecoration(labelText: 'Primary Address'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(labelText: 'Phone Number'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(labelText: 'Business Email'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _receiptHeaderCtrl,
                      decoration: const InputDecoration(labelText: 'Receipt Header Note'),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    TextField(
                      controller: _receiptFooterCtrl,
                      decoration: const InputDecoration(labelText: 'Receipt Footer Thank-You'),
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    AppButton(
                      label: _saving ? 'Saving...' : 'Save Café Branding',
                      icon: Icons.save_outlined,
                      isPosPrimary: true,
                      onPressed: _saving ? null : _save,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              Card(
                child: ListTile(
                  leading: const Icon(Icons.lock_outline),
                  title: const Text('Protected Platform Copyright'),
                  subtitle: Text(profile.platformCopyright),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
