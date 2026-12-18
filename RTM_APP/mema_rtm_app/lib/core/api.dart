import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'models.dart';

/// CRM mobile API client (see app/api/mobile/* in the MEMA website repo).
class ApiClient {
  final Dio dio;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  bool _refreshing = false;

  ApiClient()
    : dio = Dio(
        BaseOptions(
          baseUrl: const String.fromEnvironment(
            'API_BASE_URL',
            defaultValue: 'https://mema.co.tz',
          ),
          connectTimeout: const Duration(seconds: 15),
          receiveTimeout: const Duration(seconds: 30),
          headers: {'Accept': 'application/json'},
        ),
      ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await accessToken;
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (error, handler) async {
          final status = error.response?.statusCode;
          final path = error.requestOptions.path;
          final isAuthEndpoint =
              path.contains('/api/mobile/login') ||
              path.contains('/api/mobile/mfa') ||
              path.contains('/api/mobile/refresh');
          if (status == 401 && !_refreshing && !isAuthEndpoint) {
            _refreshing = true;
            try {
              if (await _tryRefresh()) {
                final retry = await dio.fetch(error.requestOptions);
                _refreshing = false;
                return handler.resolve(retry);
              }
            } catch (_) {
              // fall through with the original error
            } finally {
              _refreshing = false;
            }
          }
          handler.next(error);
        },
      ),
    );
  }

  Future<String?> get accessToken async {
    try {
      return await _storage.read(key: 'access_token');
    } catch (_) {
      return null;
    }
  }

  Future<String?> get refreshTokenValue async {
    try {
      return await _storage.read(key: 'refresh_token');
    } catch (_) {
      return null;
    }
  }

  Future<void> saveTokens(String access, String refresh) async {
    try {
      await _storage.write(key: 'access_token', value: access);
      await _storage.write(key: 'refresh_token', value: refresh);
    } catch (_) {}
  }

  Future<AppUser?> loadCachedUser() async {
    try {
      final raw = await _storage.read(key: 'user_json');
      if (raw == null || raw.isEmpty) return null;
      return AppUser.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }

  Future<void> saveUser(AppUser user) async {
    try {
      await _storage.write(key: 'user_json', value: jsonEncode(user.toJson()));
    } catch (_) {}
  }

  Future<void> clearTokens() async {
    try {
      await _storage.delete(key: 'access_token');
      await _storage.delete(key: 'refresh_token');
      await _storage.delete(key: 'user_json');
    } catch (_) {}
  }

  Future<bool> _tryRefresh() async {
    final refresh = await refreshTokenValue;
    if (refresh == null || refresh.isEmpty) return false;
    try {
      final res = await dio.post(
        '/api/mobile/refresh',
        data: {'refreshToken': refresh},
      );
      final data = res.data as Map<String, dynamic>;
      final access = data['accessToken'] as String?;
      final newRefresh = data['refreshToken'] as String?;
      if (access != null && newRefresh != null) {
        await saveTokens(access, newRefresh);
        return true;
      }
    } catch (_) {}
    return false;
  }

  Future<Response<dynamic>> login(
    String email,
    String password,
    String deviceName,
  ) {
    return dio.post(
      '/api/mobile/login',
      data: {
        'email': email.trim(),
        'password': password,
        'deviceName': deviceName,
      },
    );
  }

  Future<Response<dynamic>> submitMfa(
    String challengeToken,
    String step,
    String code,
    String deviceName,
  ) {
    return dio.post(
      '/api/mobile/mfa',
      data: {
        'challengeToken': challengeToken,
        'step': step,
        'code': code.trim(),
        'deviceName': deviceName,
      },
    );
  }

  /// Asks the server to build today's work plan around the agent's position
  /// (Google Places → Gemini grounded search → CRM outlet scoring).
  Future<({String source, List<AiPlanStop> plan})> aiPlan(
    double lat,
    double lng, {
    double radiusKm = 5,
  }) async {
    final res = await dio.post(
      '/api/mobile/ai-plan',
      data: {'lat': lat, 'lng': lng, 'radiusKm': radiusKm},
    );
    final data = res.data as Map<String, dynamic>;
    final plan = ((data['plan'] as List?) ?? [])
        .map((e) => AiPlanStop.fromJson(e as Map<String, dynamic>))
        .where((s) => s.lat != 0 || s.lng != 0)
        .toList();
    return (source: data['source'] as String? ?? 'crm-outlets', plan: plan);
  }

  Future<Map<String, dynamic>> me() async {
    final res = await dio.get('/api/mobile/me');
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> today(String date) async {
    final res = await dio.get(
      '/api/mobile/today',
      queryParameters: {'date': date},
    );
    return res.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> attendance(
    String action,
    double? lat,
    double? lng,
    double? accuracy,
    bool selfieTaken,
  ) async {
    final res = await dio.post(
      '/api/mobile/attendance',
      data: {
        'action': action,
        'lat': lat,
        'lng': lng,
        'accuracy': accuracy,
        'selfieTaken': selfieTaken,
      },
    );
    return res.data as Map<String, dynamic>;
  }

  Future<List<Outlet>> outlets(String q) async {
    final res = await dio.get(
      '/api/mobile/outlets',
      queryParameters: q.isEmpty ? null : {'q': q},
    );
    final data = res.data as Map<String, dynamic>;
    return ((data['outlets'] as List?) ?? [])
        .map((e) => Outlet.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<Map<String, dynamic>> syncVisits(
    List<VisitRecord> visits,
    List<Map<String, dynamic>> pings,
  ) async {
    final res = await dio.post(
      '/api/mobile/visits/batch',
      data: {
        'visits': visits.map((v) => v.toSyncJson()).toList(),
        'pings': pings,
      },
    );
    return res.data as Map<String, dynamic>;
  }

  /// Uploads one customer-visit photo to the CRM (after the visit syncs).
  Future<bool> uploadVisitPhoto(
    String syncId,
    String photoKey,
    String filePath,
  ) async {
    try {
      final form = FormData.fromMap({
        'syncId': syncId,
        'photoKey': photoKey,
        'photo': await MultipartFile.fromFile(filePath, filename: 'visit.jpg'),
      });
      final res = await dio.post('/api/mobile/visit-photo', data: form);
      return res.statusCode == 200 || res.statusCode == 201;
    } catch (_) {
      return false;
    }
  }

  /// Uploads the Day-In selfie as the agent's CRM profile photo (map avatar).
  /// Returns the server photo URL on success, null on failure.
  Future<String?> uploadProfilePhoto(String filePath) async {
    try {
      final form = FormData.fromMap({
        'photo': await MultipartFile.fromFile(filePath, filename: 'selfie.jpg'),
      });
      final res = await dio.post('/api/mobile/profile/photo', data: form);
      final data = res.data;
      if (res.statusCode == 200 && data is Map<String, dynamic>) {
        return data['photoUrl'] as String?;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Future<Map<String, dynamic>> earnings(int month, int year) async {
    final res = await dio.get(
      '/api/mobile/earnings',
      queryParameters: {'month': month, 'year': year},
    );
    return res.data as Map<String, dynamic>;
  }

  Future<(List<PackageOption>, List<PackageOption>)> catalogue() async {
    final res = await dio.get('/api/mobile/catalogue');
    final data = res.data as Map<String, dynamic>;
    final fwa = ((data['fwaPackages'] as List?) ?? []).map((e) {
      final j = e as Map<String, dynamic>;
      return PackageOption(
        id: j['id'] as String? ?? '',
        name: j['name'] as String? ?? 'FWA package',
        priceTzs: (j['priceTzs'] as num?)?.toDouble() ?? 0,
        detail: '${j['speedMbps'] ?? ''} Mbps',
        line: 'FWA',
      );
    }).toList();
    final sme = ((data['smeCombos'] as List?) ?? []).map((e) {
      final j = e as Map<String, dynamic>;
      return PackageOption(
        id: j['id'] as String? ?? '',
        name: j['name'] as String? ?? 'SME Combo',
        priceTzs: (j['priceTzs'] as num?)?.toDouble() ?? 0,
        detail: j['detail'] as String? ?? '',
        line: 'SME',
      );
    }).toList();
    return (fwa, sme);
  }
}
