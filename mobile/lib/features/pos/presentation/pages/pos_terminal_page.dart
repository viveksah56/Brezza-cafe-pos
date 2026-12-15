import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/responsive/breakpoints.dart';
import '../../../../design_system/theme/app_text_theme.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../data/repositories/pos_repository.dart';

class PosTerminalPage extends ConsumerStatefulWidget {
  const PosTerminalPage({super.key});

  @override
  ConsumerState<PosTerminalPage> createState() => _PosTerminalPageState();
}

class _PosTerminalPageState extends ConsumerState<PosTerminalPage> {
  final Map<String, int> _cart = {};
  String _search = '';

  void _increment(String name) => setState(() => _cart[name] = (_cart[name] ?? 0) + 1);

  void _decrement(String name) {
    setState(() {
      final current = _cart[name] ?? 0;
      if (current <= 1) {
        _cart.remove(name);
      } else {
        _cart[name] = current - 1;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final asyncMenu = ref.watch(posMenuProvider);
    final catalog = asyncMenu.value ?? const <PosMenuItemModel>[];
    final filtered = catalog
        .where((e) => e.isAvailable && e.nameEn.toLowerCase().contains(_search.toLowerCase()))
        .toList();

    BigInt subtotalPaisa = BigInt.zero;
    for (final entry in _cart.entries) {
      final match = catalog.where((e) => e.nameEn == entry.key).firstOrNull;
      if (match != null) {
        subtotalPaisa += match.basePricePaisa * BigInt.from(entry.value);
      }
    }
    final totalItems = _cart.values.fold<int>(0, (a, b) => a + b);

    final productArea = Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Row(
            children: [
              Expanded(
                child: AppSearchField(
                  hintText: 'Search menu items...',
                  onChanged: (v) => setState(() => _search = v),
                ),
              ),
              const SizedBox(width: AppSpacing.md),
              const AppStatusBadge(label: 'Online', kind: AppStatusKind.success),
            ],
          ),
        ),
        Expanded(
          child: asyncMenu.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (err, _) => AppErrorState(
              title: 'Unable to load POS catalog',
              error: err,
              onRetry: () => ref.invalidate(posMenuProvider),
            ),
            data: (_) {
              if (filtered.isEmpty) {
                return const AppEmptyState(
                  icon: Icons.coffee_outlined,
                  title: 'No available menu items',
                  message: 'Clear your search or check Menu 86 availability.',
                );
              }
              return RefreshIndicator(
                onRefresh: () => ref.refresh(posMenuProvider.future),
                child: GridView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg),
                  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                    maxCrossAxisExtent: 220,
                    mainAxisSpacing: AppSpacing.md,
                    crossAxisSpacing: AppSpacing.md,
                    childAspectRatio: 1.25,
                  ),
                  itemCount: filtered.length,
                  itemBuilder: (context, i) {
                    final item = filtered[i];
                    final qty = _cart[item.nameEn] ?? 0;
                    final cs = Theme.of(context).colorScheme;
                    return Card(
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => _increment(item.nameEn),
                        child: Padding(
                          padding: const EdgeInsets.all(AppSpacing.md),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Expanded(
                                    child: Text(
                                      item.nameEn,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleMedium
                                          ?.copyWith(fontWeight: FontWeight.w600),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                  if (qty > 0)
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: cs.primary,
                                        borderRadius: BorderRadius.circular(999),
                                      ),
                                      child: Text(
                                        'x$qty',
                                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                                              color: cs.onPrimary,
                                              fontWeight: FontWeight.w700,
                                            ),
                                      ),
                                    ),
                                ],
                              ),
                              Text(
                                MoneyUtils.formatNpr(item.basePricePaisa),
                                style: AppTextTheme.tabular(
                                  Theme.of(context)
                                      .textTheme
                                      .labelLarge!
                                      .copyWith(color: cs.primary, fontWeight: FontWeight.w700),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ),
      ],
    );

    final cartPanel = Card(
      margin: const EdgeInsets.all(AppSpacing.lg),
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Current Ticket ($totalItems)',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                if (_cart.isNotEmpty)
                  TextButton(
                    onPressed: () => setState(_cart.clear),
                    child: const Text('Clear'),
                  ),
              ],
            ),
            const Divider(height: 24),
            Expanded(
              child: _cart.isEmpty
                  ? const AppEmptyState(
                      icon: Icons.shopping_bag_outlined,
                      title: 'Empty ticket',
                      message: 'Tap menu items on the left to build an order.',
                    )
                  : ListView(
                      children: [
                        for (final e in _cart.entries)
                          ListTile(
                            contentPadding: EdgeInsets.zero,
                            title: Text(e.key, style: const TextStyle(fontWeight: FontWeight.w600)),
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                IconButton(
                                  tooltip: 'Decrease quantity',
                                  icon: const Icon(Icons.remove_circle_outline, size: 20),
                                  onPressed: () => _decrement(e.key),
                                ),
                                Text('x${e.value}'),
                                IconButton(
                                  tooltip: 'Increase quantity',
                                  icon: const Icon(Icons.add_circle_outline, size: 20),
                                  onPressed: () => _increment(e.key),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
            ),
            const Divider(height: 24),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Subtotal', style: Theme.of(context).textTheme.titleMedium),
                Text(
                  MoneyUtils.formatNpr(subtotalPaisa),
                  style: AppTextTheme.tabular(
                    Theme.of(context)
                        .textTheme
                        .titleLarge!
                        .copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            AppButton(
              label: 'Collect Payment',
              icon: Icons.payments_outlined,
              isPosPrimary: true,
              onPressed: _cart.isEmpty
                  ? null
                  : () => context.go('/payments', extra: subtotalPaisa),
            ),
          ],
        ),
      ),
    );

    return AppResponsiveLayout(
      compact: (_) => Column(
        children: [
          Expanded(child: productArea),
          Container(
            padding: const EdgeInsets.all(AppSpacing.lg),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surface,
              border: Border(top: BorderSide(color: Theme.of(context).dividerColor)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '$totalItems item(s)',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    Text(
                      MoneyUtils.formatNpr(subtotalPaisa),
                      style: AppTextTheme.tabular(
                        Theme.of(context)
                            .textTheme
                            .titleMedium!
                            .copyWith(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
                AppButton(
                  label: 'Checkout',
                  icon: Icons.payments_outlined,
                  isPosPrimary: true,
                  onPressed: _cart.isEmpty
                      ? null
                      : () => context.go('/payments', extra: subtotalPaisa),
                ),
              ],
            ),
          ),
        ],
      ),
      expanded: (_) => Row(
        children: [
          Expanded(flex: 3, child: productArea),
          Expanded(flex: 2, child: cartPanel),
        ],
      ),
    );
  }
}
