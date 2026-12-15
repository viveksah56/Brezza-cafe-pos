import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/providers/api_provider.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';

class EffectiveSettingRecord {
  const EffectiveSettingRecord({
    required this.key,
    required this.category,
    required this.labelEn,
    required this.description,
    required this.value,
    required this.sourceScope,
    required this.state,
    required this.editable,
    required this.revision,
  });

  final String key;
  final String category;
  final String labelEn;
  final String description;
  final Object? value;
  final String sourceScope;
  final String state;
  final bool editable;
  final int revision;
}

class MobileSettingsRepository {
  const MobileSettingsRepository(this._client);
  final BrezzaApiClient _client;

  Future<List<EffectiveSettingRecord>> fetchEffectiveSettings() async {
    final res = await _client.raw.get<Map<String, dynamic>>('/api/v1/settings/effective');
    final raw = (res.data?['data'] as List<dynamic>?) ?? const <dynamic>[];
    return raw.whereType<Map<String, dynamic>>().map((m) {
      return EffectiveSettingRecord(
        key: (m['key'] ?? '').toString(),
        category: (m['category'] ?? 'POS').toString(),
        labelEn: (m['labelEn'] ?? m['key'] ?? '').toString(),
        description: (m['description'] ?? '').toString(),
        value: m['value'],
        sourceScope: (m['sourceScope'] ?? 'SYSTEM').toString(),
        state: (m['state'] ?? 'DEFAULT').toString(),
        editable: m['editable'] == true,
        revision: (m['revision'] as num?)?.toInt() ?? 0,
      );
    }).toList();
  }
}

final mobileSettingsRepositoryProvider = Provider<MobileSettingsRepository>((ref) {
  return MobileSettingsRepository(ref.watch(apiClientProvider));
});

final effectiveSettingsProvider = FutureProvider<List<EffectiveSettingRecord>>((ref) {
  return ref.watch(mobileSettingsRepositoryProvider).fetchEffectiveSettings();
});

class EffectiveSettingsPage extends ConsumerWidget {
  const EffectiveSettingsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncSettings = ref.watch(effectiveSettingsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('System & POS Settings'),
        actions: [
          IconButton(
            tooltip: 'Refresh settings',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(effectiveSettingsProvider),
          ),
        ],
      ),
      body: asyncSettings.when(
        loading: () => const AppSkeletonList(itemCount: 5),
        error: (err, _) => AppErrorState(
          title: 'Unable to load effective settings',
          error: err,
          onRetry: () => ref.invalidate(effectiveSettingsProvider),
        ),
        data: (items) {
          if (items.isEmpty) {
            return const AppEmptyState(
              icon: Icons.tune_outlined,
              title: 'No settings available',
              message: 'Pull down to reload effective outlet configuration.',
            );
          }
          return RefreshIndicator(
            onRefresh: () => ref.refresh(effectiveSettingsProvider.future),
            child: ListView.separated(
              padding: const EdgeInsets.all(AppSpacing.lg),
              itemCount: items.length,
              separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
              itemBuilder: (context, idx) {
                final item = items[idx];
                return Card(
                  child: ListTile(
                    title: Text(
                      item.labelEn,
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    subtitle: Text(
                      '${item.description}\n${item.sourceScope} · ${item.state} · rev ${item.revision}',
                    ),
                    isThreeLine: true,
                    trailing: AppStatusBadge(
                      label: '${item.value}',
                      kind: item.state == 'LOCKED'
                          ? AppStatusKind.warning
                          : item.state == 'OVERRIDE'
                              ? AppStatusKind.success
                              : AppStatusKind.info,
                    ),
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
