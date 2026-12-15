import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_metric_card.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class ShiftManagementPage extends ConsumerStatefulWidget {
  const ShiftManagementPage({super.key});

  @override
  ConsumerState<ShiftManagementPage> createState() => _ShiftManagementPageState();
}

class _ShiftManagementPageState extends ConsumerState<ShiftManagementPage> {
  final _countedCtrl = TextEditingController();
  bool _closing = false;

  @override
  void dispose() {
    _countedCtrl.dispose();
    super.dispose();
  }

  Future<void> _closeShift() async {
    if (_closing) return;
    final npr = double.tryParse(_countedCtrl.text.trim());
    if (npr == null || npr < 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid counted cash amount in NPR')),
      );
      return;
    }
    final paisa = (npr * 100).round().toString();
    setState(() => _closing = true);
    try {
      await ref.read(operationsRepositoryProvider).closeCurrentShift(paisa);
      ref.invalidate(activeShiftProvider);
      if (!mounted) return;
      _countedCtrl.clear();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Shift closed and cash drawer reconciled')),
      );
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Shift close failed: $err')),
      );
    } finally {
      if (mounted) setState(() => _closing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final shiftAsync = ref.watch(activeShiftProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Shift & Cash Drawer'),
        actions: [
          IconButton(
            tooltip: 'Refresh shift',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(activeShiftProvider),
          ),
        ],
      ),
      body: shiftAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => AppErrorState(
          title: 'Unable to load active shift',
          error: err,
          onRetry: () => ref.invalidate(activeShiftProvider),
        ),
        data: (shift) {
          return RefreshIndicator(
            onRefresh: () => ref.refresh(activeShiftProvider.future),
            child: ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                if (shift == null)
                  const AppEmptyState(
                    icon: Icons.lock_clock_outlined,
                    title: 'No open register shift',
                    message: 'Open a new shift from the POS or Cashier terminal to begin tracking drawer cash.',
                  )
                else ...[
                  AppMetricCard(
                    title: 'Opening Float',
                    value: MoneyUtils.formatNpr(shift.openingFloatPaisa),
                    icon: Icons.point_of_sale_outlined,
                    subtitle: 'Shift ${shift.slug} · Opened ${shift.openedAt}',
                    badgeLabel: 'Shift Open',
                    badgeKind: AppStatusKind.success,
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  AppSectionCard(
                    title: 'Close Shift & Count Drawer',
                    subtitle: 'Enter physical cash counted in the register drawer (NPR)',
                    icon: Icons.calculate_outlined,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          controller: _countedCtrl,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          decoration: const InputDecoration(
                            labelText: 'Counted Drawer Cash (NPR)',
                            hintText: 'e.g. 14850',
                            prefixIcon: Icon(Icons.payments_outlined),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.lg),
                        AppButton(
                          label: _closing ? 'Closing Shift...' : 'Close Shift & Reconcile',
                          icon: Icons.lock_clock_outlined,
                          isPosPrimary: true,
                          onPressed: _closing ? null : _closeShift,
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}
