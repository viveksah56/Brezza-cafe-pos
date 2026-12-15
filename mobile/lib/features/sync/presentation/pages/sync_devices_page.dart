import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class SyncDevicesPage extends ConsumerWidget {
  const SyncDevicesPage({super.key});

  void _openDeviceSheet(BuildContext context, RegisteredDeviceRecord d) {
    showAppDetailSheet<void>(
      context: context,
      title: d.name,
      subtitle: '${d.outletName} · ${d.platform}',
      badgeLabel: d.isActive ? 'Active' : 'Revoked',
      badgeKind: d.isActive ? AppStatusKind.success : AppStatusKind.error,
      children: [
        AppDetailRow(label: 'Device Name', value: d.name),
        AppDetailRow(label: 'Device Slug', value: d.slug),
        AppDetailRow(label: 'Assigned Outlet', value: d.outletName),
        AppDetailRow(label: 'Platform', value: d.platform),
        AppDetailRow(label: 'Status', value: d.isActive ? 'Active' : 'Revoked'),
      ],
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final devicesAsync = ref.watch(registeredDevicesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Offline Sync & Devices'),
        actions: [
          IconButton(
            tooltip: 'Refresh devices',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(registeredDevicesProvider),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(registeredDevicesProvider.future),
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            const AppSectionCard(
              title: 'Offline Outbox & Sync Policy',
              subtitle: 'Local Drift queue for uninterrupted cash POS service',
              icon: Icons.cloud_done_outlined,
              trailing: AppStatusBadge(
                label: 'Ready',
                kind: AppStatusKind.success,
              ),
              child: Text(
                'Cash POS works offline via local SQLite Drift outbox and replays safely once reconnected. Digital payment gateways (Fonepay, eSewa, Khalti, NEPALPAY) remain online-only to prevent unverified settlement.',
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            devicesAsync.when(
              loading: () => const Padding(
                padding: EdgeInsets.all(AppSpacing.xl),
                child: Center(child: CircularProgressIndicator()),
              ),
              error: (err, _) => AppErrorState(
                title: 'Unable to load registered terminals',
                error: err,
                onRetry: () => ref.invalidate(registeredDevicesProvider),
              ),
              data: (devices) {
                final activeCount = devices.where((d) => d.isActive).length;
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    AppMetricCard(
                      title: 'Active POS Terminals',
                      value: '$activeCount / ${devices.length}',
                      icon: Icons.tablet_mac_outlined,
                      subtitle: 'Tap any terminal to inspect binding & status',
                      badgeLabel: activeCount > 0 ? 'Online' : 'None',
                      badgeKind: activeCount > 0 ? AppStatusKind.success : AppStatusKind.neutral,
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    if (devices.isEmpty)
                      const AppEmptyState(
                        icon: Icons.devices_outlined,
                        title: 'No registered POS terminals',
                        message: 'Authorize a tablet or mobile terminal from your outlet settings.',
                      )
                    else
                      for (final d in devices) ...[
                        Card(
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: Theme.of(context).colorScheme.secondary,
                              child: Icon(
                                Icons.tablet_mac_outlined,
                                size: 18,
                                color: Theme.of(context).colorScheme.onSecondary,
                              ),
                            ),
                            title: Text(
                              d.name,
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                            subtitle: Text('${d.outletName} · ${d.platform} · ${d.slug}'),
                            trailing: AppStatusBadge(
                              label: d.isActive ? 'Active' : 'Revoked',
                              kind: d.isActive ? AppStatusKind.success : AppStatusKind.error,
                            ),
                            onTap: () => _openDeviceSheet(context, d),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                      ],
                  ],
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
