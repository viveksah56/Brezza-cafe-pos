class CursorPage<T> {
  const CursorPage({
    required this.items,
    required this.limit,
    required this.nextCursor,
    required this.hasNextPage,
  });

  final List<T> items;
  final int limit;
  final String? nextCursor;
  final bool hasNextPage;
}
