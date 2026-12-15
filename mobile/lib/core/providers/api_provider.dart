import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../network/api_client.dart';

const String kDefaultApiBaseUrl = String.fromEnvironment(
  'BREZZA_API_URL',
  defaultValue: 'http://localhost:8000',
);

final apiClientProvider = Provider<BrezzaApiClient>((ref) {
  return BrezzaApiClient(baseUrl: kDefaultApiBaseUrl);
});
