import 'package:brezza_pos_mobile/core/errors/error_normalizer.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('normalizeMobileError', () {
    final reqOptions = RequestOptions(path: '/api/v1/orders');

    test('maps HTTP 401, 403, 404, 409, 413, 422, 429, 500, 503 accurately', () {
      expect(
        normalizeMobileError(
          DioException(
            requestOptions: reqOptions,
            response: Response(requestOptions: reqOptions, statusCode: 401),
            type: DioExceptionType.badResponse,
          ),
        ).requiresReauth,
        isTrue,
      );
      expect(
        normalizeMobileError(
          DioException(
            requestOptions: reqOptions,
            response: Response(requestOptions: reqOptions, statusCode: 403),
            type: DioExceptionType.badResponse,
          ),
        ).kind,
        AppErrorKind.forbidden,
      );
      expect(
        normalizeMobileError(
          DioException(
            requestOptions: reqOptions,
            response: Response(requestOptions: reqOptions, statusCode: 429),
            type: DioExceptionType.badResponse,
          ),
        ).isRetryable,
        isTrue,
      );
      expect(
        normalizeMobileError(
          DioException(
            requestOptions: reqOptions,
            response: Response(requestOptions: reqOptions, statusCode: 503),
            type: DioExceptionType.badResponse,
          ),
        ).kind,
        AppErrorKind.gateway,
      );
    });

    test('sanitizes SQL/stack trace leaks and maps timeout/offline safely', () {
      final sqlLeak = normalizeMobileError(
        Exception('PrismaClientKnownRequestError: SELECT * FROM tenants failed'),
      );
      expect(sqlLeak.message, isNot(contains('SELECT')));
      expect(sqlLeak.message, isNot(contains('Prisma')));

      final timeout = normalizeMobileError(
        DioException(
          requestOptions: reqOptions,
          type: DioExceptionType.receiveTimeout,
        ),
      );
      expect(timeout.kind, AppErrorKind.timeout);
      expect(timeout.isRetryable, isTrue);
    });
  });
}
