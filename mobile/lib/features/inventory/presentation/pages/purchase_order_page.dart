import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/operations_repository.dart';

class PurchaseOrderPage extends ConsumerStatefulWidget {
  const PurchaseOrderPage({super.key});

  @override
  ConsumerState<PurchaseOrderPage> createState() => _PurchaseOrderPageState();
}

class _PurchaseOrderPageState extends ConsumerState<PurchaseOrderPage> {
  final _unitCostCtrl = TextEditingController(text: '250');
  String? _selectedSupplierId;
  String? _selectedIngredientId;
  String? _selectedOutletId;
  int _qty = 5;
  bool _submitting = false;

  @override
  void dispose() {
    _unitCostCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitOrder() async {
    if (_selectedOutletId == null ||
        _selectedSupplierId == null ||
        _selectedIngredientId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select outlet, supplier, and ingredient')),
      );
      return;
    }
    final unitCostNpr = int.tryParse(_unitCostCtrl.text.trim()) ?? 0;
    if (unitCostNpr <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a valid unit cost in NPR')),
      );
      return;
    }
    setState(() => _submitting = true);
    try {
      await ref.read(operationsRepositoryProvider).createPurchaseOrder(
            outletId: _selectedOutletId!,
            supplierId: _selectedSupplierId!,
            ingredientId: _selectedIngredientId!,
            orderedMilli: '${_qty * 1000}',
            unitCostPaisa: '${unitCostNpr * 100}',
          );
      ref.invalidate(purchaseOrdersListProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Purchase Order submitted to backend')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to submit PO: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final asyncSuppliers = ref.watch(suppliersListProvider);
    final asyncIngredients = ref.watch(ingredientsListProvider);
    final asyncOutlets = ref.watch(outletsListProvider);
    final asyncOrders = ref.watch(purchaseOrdersListProvider);

    final suppliers = asyncSuppliers.valueOrNull ?? const <SupplierRecord>[];
    final ingredients = asyncIngredients.valueOrNull ?? const <IngredientRecord>[];
    final outlets = asyncOutlets.valueOrNull ?? const <OutletSummaryRecord>[];

    _selectedSupplierId ??= suppliers.isNotEmpty ? suppliers.first.supplierId : null;
    _selectedIngredientId ??=
        ingredients.isNotEmpty ? ingredients.first.ingredientId : null;
    _selectedOutletId ??= outlets.isNotEmpty ? outlets.first.outletId : null;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Purchase Orders'),
        actions: [
          IconButton(
            tooltip: 'Refresh purchase orders',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => ref.invalidate(purchaseOrdersListProvider),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(purchaseOrdersListProvider.future),
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            AppSectionCard(
              title: 'New Purchase Order',
              subtitle: 'Restock ingredients from approved suppliers',
              icon: Icons.add_shopping_cart_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (outlets.isNotEmpty)
                    DropdownButtonFormField<String>(
                      initialValue: _selectedOutletId,
                      decoration: const InputDecoration(labelText: 'Receiving Outlet'),
                      items: outlets
                          .map((o) => DropdownMenuItem(value: o.outletId, child: Text(o.name)))
                          .toList(),
                      onChanged: (v) => setState(() => _selectedOutletId = v),
                    ),
                  const SizedBox(height: AppSpacing.md),
                  if (suppliers.isNotEmpty)
                    DropdownButtonFormField<String>(
                      initialValue: _selectedSupplierId,
                      decoration: const InputDecoration(labelText: 'Supplier'),
                      items: suppliers
                          .map((s) => DropdownMenuItem(value: s.supplierId, child: Text(s.name)))
                          .toList(),
                      onChanged: (v) => setState(() => _selectedSupplierId = v),
                    ),
                  const SizedBox(height: AppSpacing.md),
                  if (ingredients.isNotEmpty)
                    DropdownButtonFormField<String>(
                      initialValue: _selectedIngredientId,
                      decoration: const InputDecoration(labelText: 'Ingredient'),
                      items: ingredients
                          .map(
                            (i) => DropdownMenuItem(
                              value: i.ingredientId,
                              child: Text('${i.name} (${i.unit})'),
                            ),
                          )
                          .toList(),
                      onChanged: (v) => setState(() => _selectedIngredientId = v),
                    ),
                  const SizedBox(height: AppSpacing.md),
                  TextField(
                    controller: _unitCostCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'Unit Cost (NPR)',
                      prefixIcon: Icon(Icons.payments_outlined),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Quantity: $_qty', style: Theme.of(context).textTheme.titleSmall),
                      Row(
                        children: [
                          IconButton(
                            onPressed: _qty > 1 ? () => setState(() => _qty--) : null,
                            icon: const Icon(Icons.remove_circle_outline),
                          ),
                          IconButton(
                            onPressed: () => setState(() => _qty++),
                            icon: const Icon(Icons.add_circle_outline),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.md),
                  AppButton(
                    label: _submitting ? 'Submitting...' : 'Create Purchase Order',
                    icon: Icons.send_outlined,
                    isPosPrimary: true,
                    onPressed: _submitting ? null : _submitOrder,
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            Text('Recent Purchase Orders', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: AppSpacing.sm),
            asyncOrders.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => AppErrorState(
                title: 'Unable to load purchase orders',
                error: err,
                onRetry: () => ref.invalidate(purchaseOrdersListProvider),
              ),
              data: (orders) {
                if (orders.isEmpty) {
                  return const AppEmptyState(
                    icon: Icons.shopping_cart_outlined,
                    title: 'No purchase orders yet',
                    message: 'Create your first supplier purchase order above.',
                  );
                }
                return Column(
                  children: [
                    for (final po in orders) ...[
                      Card(
                        child: ListTile(
                          title: Text(
                            '${po.poNumber} · ${po.supplierName}',
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          subtitle: Text('${po.lineCount} line item(s)'),
                          trailing: AppStatusBadge(
                            label: po.status.toUpperCase(),
                            kind: po.status == 'received'
                                ? AppStatusKind.success
                                : AppStatusKind.info,
                          ),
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
