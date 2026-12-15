import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'paginated_response.dart';
import 'pagination_meta.dart';

class PaginationState<T> {
  const PaginationState({
    this.items = const [],
    this.meta,
    this.isLoading = false,
    this.isLoadingMore = false,
    this.error,
    this.search = '',
  });

  final List<T> items;
  final PaginationMeta? meta;
  final bool isLoading;
  final bool isLoadingMore;
  final Object? error;
  final String search;

  bool get hasNextPage => meta?.hasNextPage ?? false;

  PaginationState<T> copyWith({
    List<T>? items,
    PaginationMeta? meta,
    bool? isLoading,
    bool? isLoadingMore,
    Object? error,
    String? search,
  }) {
    return PaginationState<T>(
      items: items ?? this.items,
      meta: meta ?? this.meta,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      error: error,
      search: search ?? this.search,
    );
  }
}

typedef PageFetcher<T> = Future<PaginatedResponse<T>> Function(int page, String search);

class PaginationController<T> extends StateNotifier<PaginationState<T>> {
  PaginationController(this._fetcher) : super(const PaginationState());

  final PageFetcher<T> _fetcher;
  int _generation = 0;

  Future<void> refresh({String? search}) async {
    final nextSearch = search ?? state.search;
    final gen = ++_generation;
    state = state.copyWith(isLoading: true, isLoadingMore: false, search: nextSearch, error: null);
    try {
      final res = await _fetcher(1, nextSearch);
      if (gen != _generation) return;
      state = state.copyWith(items: res.items, meta: res.meta, isLoading: false);
    } catch (err) {
      if (gen != _generation) return;
      state = state.copyWith(isLoading: false, error: err);
    }
  }

  Future<void> loadMore() async {
    if (state.isLoading || state.isLoadingMore || !state.hasNextPage) return;
    final nextPage = (state.meta?.page ?? 1) + 1;
    final gen = _generation;
    state = state.copyWith(isLoadingMore: true, error: null);
    try {
      final res = await _fetcher(nextPage, state.search);
      if (gen != _generation) return;
      state = state.copyWith(
        items: [...state.items, ...res.items],
        meta: res.meta,
        isLoadingMore: false,
      );
    } catch (err) {
      if (gen != _generation) return;
      state = state.copyWith(isLoadingMore: false, error: err);
    }
  }
}
