import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/enums/app_enums.dart';
import '../../../../core/utils/money.dart';
import '../../../../design_system/theme/app_text_theme.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_button.dart';
import '../../../../design_system/widgets/app_section_card.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class PaymentTerminalPage extends ConsumerStatefulWidget {
  const PaymentTerminalPage({super.key, this.initialSubtotalPaisa});

  final BigInt? initialSubtotalPaisa;

  @override
  ConsumerState<PaymentTerminalPage> createState() => _PaymentTerminalPageState();
}

class _PaymentTerminalPageState extends ConsumerState<PaymentTerminalPage> {
  PaymentMethodOption _method = PaymentMethodOption.cash;
  final _promoCtrl = TextEditingController();
  final _tenderedCtrl = TextEditingController();

  @override
  void dispose() {
    _promoCtrl.dispose();
    _tenderedCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final subtotalPaisa =
        (widget.initialSubtotalPaisa != null && widget.initialSubtotalPaisa! > BigInt.zero)
            ? widget.initialSubtotalPaisa!
            : BigInt.from(130000);
    final serviceChargePaisa = subtotalPaisa ~/ BigInt.from(10);
    final taxablePaisa = subtotalPaisa + serviceChargePaisa;
    final vatPaisa = (taxablePaisa * BigInt.from(13)) ~/ BigInt.from(100);
    final totalPaisa = taxablePaisa + vatPaisa;

    final tenderedNpr = double.tryParse(_tenderedCtrl.text.trim()) ?? 0;
    final tenderedPaisa = BigInt.from((tenderedNpr * 100).round());
    final changePaisa =
        tenderedPaisa > totalPaisa ? tenderedPaisa - totalPaisa : BigInt.zero;

    final methodsAsync = ref.watch(paymentMethodsStatusProvider);
    final availableProviders = methodsAsync.maybeWhen(
      data: (list) => list.where((m) => m.available).map((m) => m.provider).toSet(),
      orElse: () => {'cash', 'manual_card'},
    );

    return Scaffold(
      appBar: AppBar(
        title: const Text('Payment Terminal'),
        actions: [
          IconButton(
            tooltip: 'Payment Operations',
            icon: const Icon(Icons.monitor_heart_outlined),
            onPressed: () => context.go('/payments/operations'),
          ),
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: AppStatusBadge(
              label: availableProviders.contains('fonepay')
                  ? 'Digital Active'
                  : 'Cash / Card Mode',
              kind: AppStatusKind.success,
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          AppSectionCard(
            title: 'Payment Method',
            subtitle: 'Select settlement method for this bill',
            icon: Icons.payments_outlined,
            child: Wrap(
              spacing: AppSpacing.sm,
              runSpacing: AppSpacing.sm,
              children: [
                for (final m in PaymentMethodOption.values)
                  ChoiceChip(
                    label: Text(m.label),
                    selected: _method == m,
                    onSelected: (_) => setState(() => _method = m),
                  ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          if (_method == PaymentMethodOption.cash) ...[
            AppSectionCard(
              title: 'Cash Tendered',
              subtitle: 'Quick change calculator in integer paisa',
              icon: Icons.calculate_outlined,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: _tenderedCtrl,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    decoration: const InputDecoration(
                      labelText: 'Cash Received (NPR)',
                      hintText: 'Leave blank for exact amount',
                      prefixIcon: Icon(Icons.payments_outlined),
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  Wrap(
                    spacing: AppSpacing.sm,
                    children: [
                      for (final preset in const [500, 1000, 2000, 5000])
                        ActionChip(
                          label: Text('NPR $preset'),
                          onPressed: () => setState(() => _tenderedCtrl.text = '$preset'),
                        ),
                    ],
                  ),
                  if (tenderedPaisa > BigInt.zero) ...[
                    const SizedBox(height: AppSpacing.sm),
                    _SummaryRow('Change Due', MoneyUtils.formatNpr(changePaisa), bold: true),
                  ],
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.md),
          ],
          AppSectionCard(
            title: 'Order Summary',
            subtitle: 'Authoritative 10% Service Charge + 13% IRD VAT',
            icon: Icons.receipt_long_outlined,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _promoCtrl,
                        decoration: const InputDecoration(hintText: 'Promo code'),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    AppButton(
                      label: 'Apply',
                      variant: AppButtonVariant.secondary,
                      onPressed: () {
                        final code = _promoCtrl.text.trim().toUpperCase();
                        if (code.isEmpty) return;
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Promo "$code" queued for server validation')),
                        );
                      },
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                _SummaryRow('Subtotal', MoneyUtils.formatNpr(subtotalPaisa)),
                _SummaryRow('Service Charge (10%)', MoneyUtils.formatNpr(serviceChargePaisa)),
                _SummaryRow('VAT (13%)', MoneyUtils.formatNpr(vatPaisa)),
                const Divider(height: 24),
                _SummaryRow('Total Due', MoneyUtils.formatNpr(totalPaisa), bold: true),
                const SizedBox(height: AppSpacing.lg),
                AppButton(
                  label: _method == PaymentMethodOption.fonepayQr
                      ? 'Generate Fonepay QR'
                      : 'Confirm ${_method.label} Settlement',
                  icon: _method == PaymentMethodOption.fonepayQr
                      ? Icons.qr_code_2
                      : Icons.check_circle_outline,
                  isPosPrimary: true,
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          'Initiated ${_method.label} settlement (${MoneyUtils.formatNpr(totalPaisa)})',
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  const _SummaryRow(this.label, this.value, {this.bold = false});
  final String label;
  final String value;
  final bool bold;

  @override
  Widget build(BuildContext context) {
    final baseStyle = bold
        ? Theme.of(context).textTheme.titleLarge!.copyWith(fontWeight: FontWeight.w700)
        : Theme.of(context).textTheme.bodyMedium!;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: baseStyle),
          Text(value, style: AppTextTheme.tabular(baseStyle)),
        ],
      ),
    );
  }
}
