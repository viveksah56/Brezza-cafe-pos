import 'package:flutter/material.dart';

/// BREZZA-BUSINESS-LOGIC-FINAL-001 §10
/// Displays public-safe effective-access restriction notices in Flutter mobile
/// without exposing confidential platform investigation details.
class AppRestrictionBanner extends StatelessWidget {
  const AppRestrictionBanner({
    super.key,
    required this.reasonCode,
    required this.message,
    this.canRenewSubscription = false,
    this.onRenewTap,
    this.onSupportTap,
  });

  final String reasonCode;
  final String message;
  final bool canRenewSubscription;
  final VoidCallback? onRenewTap;
  final VoidCallback? onSupportTap;

  bool get _isSecurityOrArchived =>
      reasonCode == 'SECURITY_REVIEW_REQUIRED' ||
      reasonCode == 'ACCOUNT_ARCHIVED';

  String get _title => switch (reasonCode) {
        'ACCOUNT_SUSPENDED' => 'Workspace Suspended',
        'BRANCH_SUSPENDED' => 'Branch Suspended',
        'SUBSCRIPTION_EXPIRED' => 'Subscription Expired',
        'FEATURE_RESTRICTED' => 'Feature Restricted',
        'PAYMENT_PROVIDER_UNAVAILABLE' => 'Payment Provider Unavailable',
        'SECURITY_REVIEW_REQUIRED' => 'Security Review Required',
        'ACCOUNT_ARCHIVED' => 'Workspace Archived',
        'MEMBERSHIP_RESTRICTED' => 'Membership Restricted',
        _ => 'Access Restricted',
      };

  @override
  Widget build(BuildContext context) {
    if (reasonCode == 'NONE') return const SizedBox.shrink();
    final scheme = Theme.of(context).colorScheme;
    final bg = _isSecurityOrArchived
        ? scheme.errorContainer
        : scheme.tertiaryContainer;
    final fg = _isSecurityOrArchived
        ? scheme.onErrorContainer
        : scheme.onTertiaryContainer;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: fg.withValues(alpha: 0.25)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                _isSecurityOrArchived
                    ? Icons.shield_outlined
                    : Icons.warning_amber_rounded,
                color: fg,
                size: 20,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  _title,
                  style: Theme.of(context)
                      .textTheme
                      .titleSmall
                      ?.copyWith(color: fg, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            message,
            style: Theme.of(context)
                .textTheme
                .bodySmall
                ?.copyWith(color: fg),
          ),
          if (canRenewSubscription || onSupportTap != null) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                if (canRenewSubscription && onRenewTap != null)
                  FilledButton.icon(
                    onPressed: onRenewTap,
                    icon: const Icon(Icons.credit_card_rounded, size: 16),
                    label: const Text('Renew Subscription'),
                  ),
                if (onSupportTap != null)
                  OutlinedButton.icon(
                    onPressed: onSupportTap,
                    icon: const Icon(Icons.support_agent_rounded, size: 16),
                    label: const Text('Contact Support'),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
