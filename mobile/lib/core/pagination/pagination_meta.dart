class PaginationMeta {
  const PaginationMeta({
    required this.page,
    required this.pageSize,
    required this.totalItems,
    required this.totalPages,
    required this.hasNextPage,
    required this.hasPreviousPage,
  });

  final int page;
  final int pageSize;
  final int totalItems;
  final int totalPages;
  final bool hasNextPage;
  final bool hasPreviousPage;

  factory PaginationMeta.fromJson(Map<String, dynamic> json) {
    final page = (json['page'] as num?)?.toInt() ?? 1;
    final pageSize = (json['pageSize'] as num? ?? json['limit'] as num?)?.toInt() ?? 20;
    final totalItems = (json['totalItems'] as num? ?? json['total'] as num?)?.toInt() ?? 0;
    final totalPages = (json['totalPages'] as num?)?.toInt() ??
        (totalItems <= 0 ? 0 : (totalItems / pageSize).ceil());

    return PaginationMeta(
      page: page,
      pageSize: pageSize,
      totalItems: totalItems,
      totalPages: totalPages,
      hasNextPage: (json['hasNextPage'] as bool?) ?? page < totalPages,
      hasPreviousPage: (json['hasPreviousPage'] as bool?) ?? (page > 1 && totalPages > 0),
    );
  }
}
