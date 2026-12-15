import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/providers/api_provider.dart';

class AuthRepository {
  AuthRepository(this._client, [FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  final BrezzaApiClient _client;
  final FlutterSecureStorage _storage;

  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/auth/login',
      data: {'email': email, 'password': password},
    );
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? {};
    final access = data['accessToken'] as String?;
    final refresh = data['refreshToken'] as String?;
    if (access != null) await _storage.write(key: 'access_token', value: access);
    if (refresh != null) await _storage.write(key: 'refresh_token', value: refresh);
    return data;
  }

  Future<Map<String, dynamic>> pinLogin({
    required String userSlug,
    required String deviceSlug,
    required String pin,
  }) async {
    final res = await _client.raw.post<Map<String, dynamic>>(
      '/api/v1/auth/pin-login',
      data: {'userSlug': userSlug, 'deviceSlug': deviceSlug, 'pin': pin},
    );
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? {};
    final access = data['accessToken'] as String?;
    if (access != null) await _storage.write(key: 'access_token', value: access);
    return data;
  }

  Future<void> logout() async {
    await _storage.delete(key: 'access_token');
    await _storage.delete(key: 'refresh_token');
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(ref.watch(apiClientProvider));
});
