import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class PaymentOperationsPage extends ConsumerWidget {
  const PaymentOperationsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final summaryAsync = ref.watch(paymentSummaryProvider);
    final pendingAsync = ref.watch(pendingIntentsProvider);
    final methodsAsync = ref.watch(paymentMethodsStatusProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Payment Operations'),
        actions: [
          IconButton(
            tooltip: 'Run recovery sweep',
            icon: const Icon(Icons.sync_problem_outlined),
            onPressed: () async {
              final messenger = ScaffoldMessenger.of(context);
              try {
                final res = await ref.read(mobileModulesRepositoryProvider).runRecoverySweep();
                ref.invalidate(pendingIntentsProvider);
                ref.invalidate(paymentSummaryProvider);
                messenger.showSnackBar(
                  SnackBar(
                    content: Text(
                      'Recovery sweep: ${res['scanned'] ?? 0} scanned, ${res['retainedUnknown'] ?? 0} retained unknown',
                    ),
                  ),
                );
              } catch (err) {
                messenger.showSnackBar(SnackBar(content: Text('Sweep failed: $err')));
              }
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(paymentSummaryProvider);
          ref.invalidate(pendingIntentsProvider);
          ref.invalidate(paymentMethodsStatusProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            summaryAsync.when(
              loading: () => const LinearProgressIndicator(),
              error: (e, _) => AppErrorState(
                title: 'Unable to load payment summary',
                error: e,
                onRetry: () => ref.invalidate(paymentSummaryProvider),
              ),
              data: (s) => Column(
                children: [
                  AppMetricCard(
                    title: 'Confirmed Collections',
                    value: MoneyUtils.formatNpr(s.confirmedCollectionsPaisa),
                    icon: Icons.payments_outlined,
                    subtitle:
                        '${s.confirmedCount} settled · Cash: ${MoneyUtils.formatNpr(s.cashCollectionsPaisa)}',
                    badgeLabel: 'Settled',
                    badgeKind: AppStatusKind.success,
                  ),
                  const SizedBox(height: AppSpacing.md),
                  AppMetricCard(
                    title: 'Pending & Uncertain Intents',
                    value: '${s.pendingCount + s.unknownCount}',
                    icon: Icons.pending_actions_outlined,
                    subtitle:
                        'Refunded: ${MoneyUtils.formatNpr(s.refundedPaisa)} · Discrepancies: ${s.discrepancyCount}',
                    badgeLabel: s.unknownCount > 0 ? 'Verify Required' : 'Clear',
                    badgeKind:
                        s.unknownCount > 0 ? AppStatusKind.warning : AppStatusKind.success,
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            AppSectionCard(
              title: 'Pending & Uncertain Recovery',
              subtitle: 'Verify unresolved attempts before collecting replacement payment',
              icon: Icons.shield_outlined,
              child: pendingAsync.when(
                loading: () => const LinearProgressIndicator(),
                error: (e, _) => AppErrorState(
                  title: 'Unable to load pending intents',
                  error: e,
                  onRetry: () => ref.invalidate(pendingIntentsProvider),
                ),
                data: (intents) {
                  if (intents.isEmpty) {
                    return const AppEmptyState(
                      icon: Icons.check_circle_outline,
                      title: 'No unresolved payment intents',
                      message: 'All digital and cash collections are authoritatively settled.',
                    );
                  }
                  return Column(
                    children: [
                      const Card(
                        child: ListTile(
                          leading: Icon(Icons.warning_amber_rounded),
                          title: Text('Payment status uncertain. Do not pay again.'),
                          subtitle: Text(
                            'Verify pending or unknown attempts authoritatively before collecting a replacement payment.',
                          ),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      ...intents.map((intent) {
                        return Card(
                          margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                          child: ListTile(
                            title: Text(
                              '${intent.orderNumber} · ${intent.provider.toUpperCase()}',
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                            subtitle: Text(
                              '${MoneyUtils.formatNpr(intent.requestedPaisa)} · ${intent.status}',
                            ),
                            trailing: FilledButton(
                              onPressed: () async {
                                await ref
                                    .read(mobileModulesRepositoryProvider)
                                    .verifyPaymentIntent(intent.intentId);
                                ref.invalidate(pendingIntentsProvider);
                                ref.invalidate(paymentSummaryProvider);
                              },
                              child: const Text('Verify'),
                            ),
                          ),
                        );
                      }),
                    ],
                  );
                },
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            AppSectionCard(
              title: 'Gateway Readiness & Circuit Health',
              subtitle: 'Live provider configuration & circuit-breaker state',
              icon: Icons.monitor_heart_outlined,
              child: methodsAsync.when(
                loading: () => const LinearProgressIndicator(),
                error: (e, _) => AppErrorState(
                  title: 'Unable to load gateway health',
                  error: e,
                  onRetry: () => ref.invalidate(paymentMethodsStatusProvider),
                ),
                data: (methods) {
                  if (methods.isEmpty) {
                    return const AppEmptyState(
                      icon: Icons.settings_ethernet_outlined,
                      title: 'No gateways configured',
                      message: 'Configure merchant payment gateways in Settings.',
                    );
                  }
                  return Column(
                    children: methods.map((m) {
                      return Card(
                        margin: const EdgeInsets.only(bottom: AppSpacing.sm),
                        child: ListTile(
                          title: Text(
                            m.provider.toUpperCase(),
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          subtitle: Text(
                            '${m.environment} · ${m.qualificationStatus} · Circuit: ${m.circuitState}',
                          ),
                          trailing: AppStatusBadge(
                            label: m.available ? 'Available' : 'Disabled',
                            kind: m.available ? AppStatusKind.success : AppStatusKind.neutral,
                          ),
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
