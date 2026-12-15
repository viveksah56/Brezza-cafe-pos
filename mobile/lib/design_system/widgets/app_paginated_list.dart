import 'package:material_ui/material_ui.dart';
import '../tokens/app_spacing.dart';

class AppPaginatedList<T> extends StatelessWidget {
  const AppPaginatedList({
    super.key,
    required this.items,
    required this.itemBuilder,
    required this.isLoading,
    required this.isLoadingMore,
    required this.hasNextPage,
    required this.onRefresh,
    required this.onLoadMore,
    this.error,
    this.emptyTitle = 'No records found',
  });

  final List<T> items;
  final Widget Function(BuildContext context, T item, int index) itemBuilder;
  final bool isLoading;
  final bool isLoadingMore;
  final bool hasNextPage;
  final Future<void> Function() onRefresh;
  final VoidCallback onLoadMore;
  final Object? error;
  final String emptyTitle;

  @override
  Widget build(BuildContext context) {
    if (isLoading && items.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (error != null && items.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Unable to load records: $error'),
              const SizedBox(height: AppSpacing.md),
              FilledButton(onPressed: onRefresh, child: const Text('Retry')),
            ],
          ),
        ),
      );
    }
    if (items.isEmpty) {
      return RefreshIndicator(
        onRefresh: onRefresh,
        child: ListView(
          children: [
            const SizedBox(height: 80),
            Center(child: Text(emptyTitle)),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: onRefresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (hasNextPage &&
              !isLoadingMore &&
              n.metrics.pixels >= n.metrics.maxScrollExtent - 160) {
            onLoadMore();
          }
          return false;
        },
        child: ListView.separated(
          padding: const EdgeInsets.all(AppSpacing.lg),
          itemCount: items.length + 1,
          separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
          itemBuilder: (ctx, idx) {
            if (idx == items.length) {
              if (isLoadingMore) {
                return const Padding(
                  padding: EdgeInsets.symmetric(vertical: AppSpacing.md),
                  child: Center(child: CircularProgressIndicator()),
                );
              }
              if (hasNextPage) {
                return Center(
                  child: OutlinedButton(
                    onPressed: onLoadMore,
                    child: const Text('Load more'),
                  ),
                );
              }
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: AppSpacing.md),
                child: Center(
                  child: Text(
                    'All records loaded',
                    style: Theme.of(ctx).textTheme.bodySmall,
                  ),
                ),
              );
            }
            return itemBuilder(ctx, items[idx], idx);
          },
        ),
      ),
    );
  }
}
