import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../design_system/tokens/app_spacing.dart';
import '../../../../design_system/widgets/app_detail_sheet.dart';
import '../../../../design_system/widgets/app_search_field.dart';
import '../../../../design_system/widgets/app_state_views.dart';
import '../../../../design_system/widgets/app_status_badge.dart';
import '../../../operations/data/repositories/mobile_modules_repository.dart';

class AuditSecurityPage extends ConsumerStatefulWidget {
  const AuditSecurityPage({super.key});

  @override
  ConsumerState<AuditSecurityPage> createState() => _AuditSecurityPageState();
}

class _AuditSecurityPageState extends ConsumerState<AuditSecurityPage> {
  String _query = '';
  String _severityFilter = 'all';
  Future<List<AuditEventRecord>>? _future;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  void _reload() {
    setState(() {
      _future = ref.read(mobileModulesRepositoryProvider).fetchAuditEvents(query: _query);
    });
  }

  AppStatusKind _kindFor(String severity) => switch (severity.toLowerCase()) {
        'critical' => AppStatusKind.error,
        'warning' => AppStatusKind.warning,
        'info' => AppStatusKind.info,
        _ => AppStatusKind.neutral,
      };

  void _openAuditSheet(AuditEventRecord ev) {
    showAppDetailSheet<void>(
      context: context,
      title: ev.action,
      subtitle: 'Event ID: ${ev.id}',
      badgeLabel: ev.severity.toUpperCase(),
      badgeKind: _kindFor(ev.severity),
      children: [
        AppDetailRow(label: 'Action', value: ev.action),
        AppDetailRow(label: 'Actor', value: ev.actorName),
        AppDetailRow(label: 'Severity', value: ev.severity.toUpperCase()),
        AppDetailRow(label: 'Timestamp', value: ev.createdAt),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Audit & Security Log'),
        actions: [
          IconButton(
            tooltip: 'Refresh audit log',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _reload,
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.lg,
              AppSpacing.lg,
              AppSpacing.lg,
              AppSpacing.sm,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppSearchField(
                  hintText: 'Search audit action (e.g. login, payment, refund)...',
                  onChanged: (val) {
                    _query = val;
                    _reload();
                  },
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: AppSpacing.sm,
                  children: [
                    for (final sev in const ['all', 'info', 'warning', 'critical'])
                      ChoiceChip(
                        label: Text(sev[0].toUpperCase() + sev.substring(1)),
                        selected: _severityFilter == sev,
                        onSelected: (_) => setState(() => _severityFilter = sev),
                      ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: FutureBuilder<List<AuditEventRecord>>(
              future: _future,
              builder: (context, snap) {
                if (snap.connectionState == ConnectionState.waiting) {
                  return const Center(child: CircularProgressIndicator());
                }
                if (snap.hasError) {
                  return AppErrorState(
                    title: 'Unable to load audit log',
                    error: snap.error!,
                    onRetry: _reload,
                  );
                }
                final allEvents = snap.data ?? const <AuditEventRecord>[];
                final events = _severityFilter == 'all'
                    ? allEvents
                    : allEvents
                        .where((e) => e.severity.toLowerCase() == _severityFilter)
                        .toList();
                if (events.isEmpty) {
                  return const AppEmptyState(
                    icon: Icons.security_outlined,
                    title: 'No matching audit events',
                    message: 'Try broadening your search or severity filter.',
                  );
                }
                return ListView.separated(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.lg,
                    AppSpacing.sm,
                    AppSpacing.lg,
                    AppSpacing.lg,
                  ),
                  itemCount: events.length,
                  separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
                  itemBuilder: (context, idx) {
                    final ev = events[idx];
                    return Card(
                      child: ListTile(
                        title: Text(
                          ev.action,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Text('${ev.actorName} · ${ev.createdAt}'),
                        trailing: AppStatusBadge(
                          label: ev.severity.toUpperCase(),
                          kind: _kindFor(ev.severity),
                        ),
                        onTap: () => _openAuditSheet(ev),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
