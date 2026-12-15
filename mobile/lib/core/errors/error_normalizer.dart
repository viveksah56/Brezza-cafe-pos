import 'package:dio/dio.dart';

enum AppErrorKind {
  validation,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  payloadTooLarge,
  rateLimited,
  server,
  gateway,
  timeout,
  offline,
  network,
  cancelled,
  unknown,
}

class NormalizedMobileError {
  const NormalizedMobileError({
    required this.kind,
    required this.title,
    required this.message,
    required this.isRetryable,
    this.statusCode,
    this.requiresReauth = false,
  });

  final AppErrorKind kind;
  final String title;
  final String message;
  final bool isRetryable;
  final int? statusCode;
  final bool requiresReauth;
}

final _sensitivePattern = RegExp(
  r'(prisma|postgresql|syntax error|select\s+.*from|stacktrace|password|secret|token|econnrefused)',
  caseSensitive: false,
);

String _safeMessage(String? raw, String fallback) {
  if (raw == null || raw.trim().isEmpty) return fallback;
  final trimmed = raw.trim();
  if (_sensitivePattern.hasMatch(trimmed) || trimmed.length > 220) {
    return fallback;
  }
  return trimmed;
}

NormalizedMobileError normalizeMobileError(Object error) {
  if (error is DioException) {
    if (error.type == DioExceptionType.cancel) {
      return const NormalizedMobileError(
        kind: AppErrorKind.cancelled,
        title: 'Request cancelled',
        message: 'The previous request was cancelled.',
        isRetryable: false,
      );
    }
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.sendTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return const NormalizedMobileError(
        kind: AppErrorKind.timeout,
        title: 'Request timed out',
        message: 'Server response timed out. For digital payments, verify status before retrying.',
        isRetryable: true,
      );
    }
    if (error.type == DioExceptionType.connectionError) {
      return const NormalizedMobileError(
        kind: AppErrorKind.offline,
        title: 'Connection unavailable',
        message: 'Unable to reach Brezza server. Cash POS remains available offline.',
        isRetryable: true,
      );
    }

    final status = error.response?.statusCode;
    final body = error.response?.data;
    final serverMsg = body is Map ? body['message']?.toString() : null;

    switch (status) {
      case 400:
      case 422:
        return NormalizedMobileError(
          kind: AppErrorKind.validation,
          statusCode: status,
          title: status == 422 ? 'Validation error' : 'Invalid request',
          message: _safeMessage(serverMsg, 'Please check your input and try again.'),
          isRetryable: false,
        );
      case 401:
        return const NormalizedMobileError(
          kind: AppErrorKind.unauthorized,
          statusCode: 401,
          title: 'Session expired',
          message: 'Please sign in again to continue.',
          isRetryable: false,
          requiresReauth: true,
        );
      case 403:
        return NormalizedMobileError(
          kind: AppErrorKind.forbidden,
          statusCode: 403,
          title: 'Permission denied',
          message: _safeMessage(
            serverMsg,
            'Your role or subscription plan does not permit this action.',
          ),
          isRetryable: false,
        );
      case 404:
        return NormalizedMobileError(
          kind: AppErrorKind.notFound,
          statusCode: 404,
          title: 'Not found',
          message: _safeMessage(serverMsg, 'The requested record could not be found.'),
          isRetryable: false,
        );
      case 409:
        return NormalizedMobileError(
          kind: AppErrorKind.conflict,
          statusCode: 409,
          title: 'Conflict detected',
          message: _safeMessage(
            serverMsg,
            'This record changed elsewhere. Refresh and review before retrying.',
          ),
          isRetryable: true,
        );
      case 413:
        return const NormalizedMobileError(
          kind: AppErrorKind.payloadTooLarge,
          statusCode: 413,
          title: 'Request too large',
          message: 'Reduce the file size (max 5 MB) and try again.',
          isRetryable: false,
        );
      case 429:
        return const NormalizedMobileError(
          kind: AppErrorKind.rateLimited,
          statusCode: 429,
          title: 'Too many requests',
          message: 'Please wait a moment before trying again.',
          isRetryable: true,
        );
      case 502:
      case 503:
      case 504:
        return NormalizedMobileError(
          kind: AppErrorKind.gateway,
          statusCode: status,
          title: 'Service temporarily unavailable',
          message: 'Upstream gateway or server is temporarily unreachable. Please retry.',
          isRetryable: true,
        );
      default:
        if (status != null && status >= 500) {
          return NormalizedMobileError(
            kind: AppErrorKind.server,
            statusCode: status,
            title: 'Unexpected server error',
            message: 'Something went wrong on our side. Please try again.',
            isRetryable: true,
          );
        }
    }
  }

  return NormalizedMobileError(
    kind: AppErrorKind.unknown,
    title: 'Unable to complete request',
    message: _safeMessage(error.toString(), 'An unexpected error occurred. Please try again.'),
    isRetryable: true,
  );
}
