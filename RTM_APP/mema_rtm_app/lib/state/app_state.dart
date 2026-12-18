import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:intl/intl.dart';
import 'package:uuid/uuid.dart';

import '../core/api.dart';
import '../core/catalogue_defaults.dart';
import '../core/models.dart';
import '../core/store.dart';
import '../core/tracking.dart';

/// Content shared into the app from another app (report/photo intake).
class PendingShare {
  final String? text;
  final List<String> files;
  const PendingShare({this.text, this.files = const []});
  bool get isEmpty => (text == null || text!.trim().isEmpty) && files.isEmpty;
}

enum AuthStatus { booting, unauthenticated, mfaRequired, authenticated }

class RtmState {
  final AuthStatus authStatus;
  final AppUser? user;
  final String? challengeToken;
  final String mfaStep; // setup | verify
  final String? mfaSecret;
  final String? otpAuthUrl;
  final List<String> recoveryCodes;
  final ThemeMode themeMode;
  final String localeCode; // 'en' | 'sw'
  final String serverStatus; // unknown | connected | offline
  final DateTime? serverCheckedAt;

  final List<Outlet> outlets;
  final List<VisitRecord> visits;
  final bool checkedIn;
  final bool checkedOut;
  final DateTime? checkInAt;
  final Map<String, double> earningsByLine; // FWA/SME/LIPA
  final List<EarningEntry> earningsEntries;
  final int gaCount;
  final int transportProjection;
  final int lipaQualified;
  final int? lipaNextBandAt;
  final List<TargetInfo> targets;
  final List<PackageOption> fwaPackages;
  final List<PackageOption> smePackages;
  final int pendingSync;
  final bool loading;
  final String? error;
  final String? notice;
  final int earningsMonth;
  final int earningsYear;
  final bool earningsFromApi;
  final PendingShare? pendingShare;
  final bool trackingActive;
  final List<AiPlanStop> aiPlan;
  final String? aiSource;
  final bool aiBusy;

  const RtmState({
    this.authStatus = AuthStatus.booting,
    this.user,
    this.challengeToken,
    this.mfaStep = 'verify',
    this.mfaSecret,
    this.otpAuthUrl,
    this.recoveryCodes = const [],
    this.themeMode = ThemeMode.light,
    this.localeCode = 'en',
    this.serverStatus = 'unknown',
    this.serverCheckedAt,
    this.outlets = const [],
    this.visits = const [],
    this.checkedIn = false,
    this.checkedOut = false,
    this.checkInAt,
    this.earningsByLine = const {'FWA': 0, 'SME': 0, 'LIPA': 0},
    this.earningsEntries = const [],
    this.gaCount = 0,
    this.transportProjection = 0,
    this.lipaQualified = 0,
    this.lipaNextBandAt,
    this.targets = const [],
    this.fwaPackages = fallbackFwaPackages,
    this.smePackages = fallbackSmeCombos,
    this.pendingSync = 0,
    this.loading = false,
    this.error,
    this.notice,
    this.earningsMonth = 0,
    this.earningsYear = 0,
    this.earningsFromApi = false,
    this.pendingShare,
    this.trackingActive = false,
    this.aiPlan = const [],
    this.aiSource,
    this.aiBusy = false,
  });

  bool get isSwahili => localeCode == 'sw';

  /// Inline EN/SW string picker for core UI copy (settings language switch).
  String tr(String en, String sw) => isSwahili ? sw : en;

  double get monthEarningsTotal =>
      earningsByLine.values.fold(0, (a, b) => a + b);
  int get visitsToday => visits.length;
  int get salesToday => visits.where((v) => v.isSale).length;

  RtmState copyWith({
    AuthStatus? authStatus,
    AppUser? user,
    bool clearUser = false,
    String? challengeToken,
    String? mfaStep,
    String? mfaSecret,
    String? otpAuthUrl,
    List<String>? recoveryCodes,
    ThemeMode? themeMode,
    String? localeCode,
    String? serverStatus,
    DateTime? serverCheckedAt,
    bool clearServerCheckedAt = false,
    List<Outlet>? outlets,
    List<VisitRecord>? visits,
    bool? checkedIn,
    bool? checkedOut,
    DateTime? checkInAt,
    bool clearCheckIn = false,
    Map<String, double>? earningsByLine,
    List<EarningEntry>? earningsEntries,
    int? gaCount,
    int? transportProjection,
    int? lipaQualified,
    int? lipaNextBandAt,
    bool clearLipaNextBand = false,
    List<TargetInfo>? targets,
    List<PackageOption>? fwaPackages,
    List<PackageOption>? smePackages,
    int? pendingSync,
    bool? loading,
    String? error,
    String? notice,
    bool clearError = false,
    bool clearNotice = false,
    int? earningsMonth,
    int? earningsYear,
    bool? earningsFromApi,
    PendingShare? pendingShare,
    bool clearPendingShare = false,
    bool? trackingActive,
    List<AiPlanStop>? aiPlan,
    String? aiSource,
    bool clearAiSource = false,
    bool? aiBusy,
  }) {
    return RtmState(
      authStatus: authStatus ?? this.authStatus,
      user: clearUser ? null : (user ?? this.user),
      challengeToken: challengeToken ?? this.challengeToken,
      mfaStep: mfaStep ?? this.mfaStep,
      mfaSecret: mfaSecret ?? this.mfaSecret,
      otpAuthUrl: otpAuthUrl ?? this.otpAuthUrl,
      recoveryCodes: recoveryCodes ?? this.recoveryCodes,
      themeMode: themeMode ?? this.themeMode,
      localeCode: localeCode ?? this.localeCode,
      serverStatus: serverStatus ?? this.serverStatus,
      serverCheckedAt: clearServerCheckedAt
          ? null
          : (serverCheckedAt ?? this.serverCheckedAt),
      outlets: outlets ?? this.outlets,
      visits: visits ?? this.visits,
      checkedIn: checkedIn ?? this.checkedIn,
      checkedOut: checkedOut ?? this.checkedOut,
      checkInAt: clearCheckIn ? null : (checkInAt ?? this.checkInAt),
      earningsByLine: earningsByLine ?? this.earningsByLine,
      earningsEntries: earningsEntries ?? this.earningsEntries,
      gaCount: gaCount ?? this.gaCount,
      transportProjection: transportProjection ?? this.transportProjection,
      lipaQualified: lipaQualified ?? this.lipaQualified,
      lipaNextBandAt: clearLipaNextBand
          ? null
          : (lipaNextBandAt ?? this.lipaNextBandAt),
      targets: targets ?? this.targets,
      fwaPackages: fwaPackages ?? this.fwaPackages,
      smePackages: smePackages ?? this.smePackages,
      pendingSync: pendingSync ?? this.pendingSync,
      loading: loading ?? this.loading,
      error: clearError ? null : error,
      notice: clearNotice ? null : notice,
      earningsMonth: earningsMonth ?? this.earningsMonth,
      earningsYear: earningsYear ?? this.earningsYear,
      earningsFromApi: earningsFromApi ?? this.earningsFromApi,
      pendingShare: clearPendingShare
          ? null
          : (pendingShare ?? this.pendingShare),
      trackingActive: trackingActive ?? this.trackingActive,
      aiPlan: aiPlan ?? this.aiPlan,
      aiSource: clearAiSource ? null : (aiSource ?? this.aiSource),
      aiBusy: aiBusy ?? this.aiBusy,
    );
  }
}

class RtmController extends StateNotifier<RtmState>
    with WidgetsBindingObserver {
  final LocalStore store;
  final ApiClient api;
  final NativeBridge bridge = NativeBridge();
  final Uuid _uuid = const Uuid();

  RtmController(this.store, this.api) : super(const RtmState());

  bool get _signedIn => state.authStatus == AuthStatus.authenticated;
  String get _deviceName => 'MEMA RTM Android';

  StreamSubscription<List<ConnectivityResult>>? _connSub;
  Timer? _syncTimer;
  bool _syncWatcherStarted = false;
  bool _syncInFlight = false;

  /// Auto-sync watcher: retry pending visits the moment connectivity returns,
  /// every 3 minutes while the app is open, and on app resume. All paths are
  /// guarded by [_signedIn] and [_syncInFlight], and no-op when nothing is
  /// pending, so this costs nothing while offline or signed out.
  void _startSyncWatcher() {
    if (_syncWatcherStarted) return;
    _syncWatcherStarted = true;
    WidgetsBinding.instance.addObserver(this);
    try {
      _connSub = Connectivity().onConnectivityChanged.listen((results) {
        final online = results.any((r) => r != ConnectivityResult.none);
        if (online && _signedIn) unawaited(_syncPending());
      });
    } catch (_) {
      // Connectivity plugin unavailable — periodic + lifecycle retries remain.
    }
    _syncTimer = Timer.periodic(const Duration(minutes: 3), (_) {
      if (_signedIn) unawaited(_syncPending());
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _signedIn) {
      unawaited(_syncPending());
    }
  }

  void _stopSyncWatcher() {
    WidgetsBinding.instance.removeObserver(this);
    _connSub?.cancel();
    _connSub = null;
    _syncTimer?.cancel();
    _syncTimer = null;
    _syncWatcherStarted = false;
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _connSub?.cancel();
    _syncTimer?.cancel();
    super.dispose();
  }

  Future<void> boot() async {
    try {
      await _loadSettings();
      final cached = await api.loadCachedUser();
      final token = await api.accessToken;
      if (cached != null && token != null && token.isNotEmpty) {
        await store.useAccount('agent_${cached.id}');
        state = state.copyWith(
          authStatus: AuthStatus.authenticated,
          user: cached,
          loading: true,
          clearError: true,
        );
        _startSyncWatcher();
        await refreshAll();
        return;
      }
    } catch (_) {
      // fall through to login
    }
    state = state.copyWith(
      authStatus: AuthStatus.unauthenticated,
      loading: false,
      clearError: true,
    );
  }

  Future<void> login(String email, String password) async {
    state = state.copyWith(loading: true, clearError: true, clearNotice: true);
    try {
      final res = await api.login(email, password, _deviceName);
      final data = res.data as Map<String, dynamic>;
      // Password-only sign-in: the server returns tokens directly (no authenticator step).
      final access = data['accessToken'] as String?;
      final refresh = data['refreshToken'] as String?;
      final userJson = data['user'] as Map<String, dynamic>?;
      if (access == null || refresh == null || userJson == null) {
        state = state.copyWith(
          loading: false,
          error: 'Unexpected login response. Please try again.',
        );
        return;
      }
      await api.saveTokens(access, refresh);
      final user = AppUser.fromJson(userJson);
      await store.useAccount('agent_${user.id}');
      await api.saveUser(user);
      state = state.copyWith(
        authStatus: AuthStatus.authenticated,
        user: user,
        loading: true,
        clearError: true,
      );
      _startSyncWatcher();
      await refreshAll();
    } on DioException catch (e) {
      state = state.copyWith(
        loading: false,
        error: _errorMessage(
          e,
          'Could not sign in. Check your connection and try again.',
        ),
      );
    } catch (_) {
      state = state.copyWith(
        loading: false,
        error: 'Could not sign in. Please try again.',
      );
    }
  }

  /// Builds today's work plan around the agent's current position.
  Future<void> generateAiPlan() async {
    if (!_signedIn || state.aiBusy) return;
    state = state.copyWith(aiBusy: true, clearError: true, clearNotice: true);
    try {
      final pos = await _currentPosition();
      if (pos.lat == null || pos.lng == null) {
        state = state.copyWith(
          aiBusy: false,
          error: pos.warning ?? 'Turn on location to build your AI work plan.',
        );
        return;
      }
      final result = await api.aiPlan(pos.lat!, pos.lng!);
      // Persist any CRM-assigned stops locally so they join the work plan.
      final known = await store.outlets();
      final byId = {for (final o in known) o.id: o};
      for (final stop in result.plan) {
        if (stop.outletId != null &&
            stop.outletId != 0 &&
            !byId.containsKey(stop.outletId)) {
          byId[stop.outletId!] = Outlet(
            id: stop.outletId!,
            name: stop.name,
            type: stop.suggestedProduct == 'LIPA'
                ? 'LIPA_AGENT'
                : (stop.suggestedProduct == 'SME' ? 'SME' : 'SHOP'),
            phone: stop.phone,
            address: stop.address,
            lat: stop.lat,
            lng: stop.lng,
          );
        }
      }
      await store.saveOutlets(byId.values.toList());
      state = state.copyWith(
        aiBusy: false,
        aiSource: result.source,
        aiPlan: result.plan,
        outlets: byId.values.toList(),
        notice: result.plan.isEmpty
            ? 'AI found no prospects nearby — your assigned outlets are still your work plan.'
            : 'AI work plan ready:  stop(s) ordered from your position.',
      );
    } on DioException catch (e) {
      state = state.copyWith(
        aiBusy: false,
        error: _errorMessage(
          e,
          'Could not build your AI work plan. Your assigned outlets are still available.',
        ),
      );
    } catch (_) {
      state = state.copyWith(
        aiBusy: false,
        error:
            'Could not build your AI work plan right now. Your assigned outlets are still available in the work plan.',
      );
    }
  }

  Future<void> logout() async {
    _stopSyncWatcher();
    try {
      await bridge.stopTracking();
      final raw = await bridge.readPingFileRaw();
      if (raw.isNotEmpty) await bridge.clearPings(raw);
      await api.clearTokens();
      await store.deleteKv('tracking_active');
    } catch (_) {}
    final theme = state.themeMode;
    final locale = state.localeCode;
    state = RtmState(
      authStatus: AuthStatus.unauthenticated,
      themeMode: theme,
      localeCode: locale,
    );
  }

  Future<void> checkInitialShare() async {
    try {
      final raw = await bridge.getInitialShare();
      if (raw != null) setPendingShare(raw);
    } catch (_) {}
  }

  void setPendingShare(Map<String, dynamic> raw) {
    final text = raw['text']?.toString();
    final files = ((raw['files'] as List?) ?? [])
        .map((e) => e.toString())
        .toList();
    final share = PendingShare(text: text, files: files);
    if (!share.isEmpty) {
      state = state.copyWith(
        pendingShare: share,
        notice:
            'Report/photo received from another app — tap to save it to an outlet visit.',
      );
    }
  }

  void clearPendingShare() {
    state = state.copyWith(clearPendingShare: true);
  }

  Future<bool> uploadSelfie(String path) async {
    final url = await api.uploadProfilePhoto(path);
    if (url != null) {
      final user = state.user;
      if (user != null) {
        final updated = user.copyWith(photoUrl: url);
        await api.saveUser(updated);
        state = state.copyWith(
          user: updated,
          notice: 'Profile photo updated — it will show on the CRM live map.',
        );
      } else {
        state = state.copyWith(
          notice: 'Profile photo updated — it will show on the CRM live map.',
        );
      }
      return true;
    }
    return false;
  }

  Future<void> refreshAll() async {
    if (!_signedIn) return;
    await checkInitialShare();
    if (await store.getKv('tracking_active') == '1' && !state.trackingActive) {
      await bridge.startTracking();
      state = state.copyWith(trackingActive: true);
    }
    state = state.copyWith(loading: true, clearError: true);
    try {
      await _syncPending();
      final me = await api.me();
      state = state.copyWith(
        serverStatus: 'connected',
        serverCheckedAt: DateTime.now(),
      );
      final userJson = me['user'] as Map<String, dynamic>?;
      final targets = ((me['targets'] as List?) ?? []).map((e) {
        final j = e as Map<String, dynamic>;
        return TargetInfo(
          category: j['category'] as String? ?? '',
          target: (j['target'] as num?)?.toDouble() ?? 0,
          achieved: (j['achieved'] as num?)?.toDouble() ?? 0,
        );
      }).toList();
      final todayStr = DateFormat('yyyy-MM-dd').format(DateTime.now());
      final todayData = await api.today(todayStr);
      await _loadToday(
        todayData,
        targets: targets,
        user: userJson == null ? null : AppUser.fromJson(userJson),
      );
      await _loadCatalogue();
      final month = state.earningsMonth == 0
          ? DateTime.now().month
          : state.earningsMonth;
      final year = state.earningsYear == 0
          ? DateTime.now().year
          : state.earningsYear;
      await _loadEarnings(month, year);
    } catch (e) {
      // Offline: fall back to locally cached data.
      try {
        final outlets = await store.outlets();
        final visits = await store.visits();
        final pending = await store.pendingVisits();
        if (outlets.isNotEmpty) {
          state = state.copyWith(
            loading: false,
            outlets: outlets,
            visits: visits,
            pendingSync: pending.length,
            serverStatus: 'offline',
            serverCheckedAt: DateTime.now(),
            notice:
                'You are offline — showing saved data. Visits will sync when you reconnect.',
          );
          return;
        }
      } catch (_) {}
      state = state.copyWith(
        loading: false,
        serverStatus: 'offline',
        serverCheckedAt: DateTime.now(),
        error:
            'Could not load your day plan. Check your connection and pull to refresh.',
      );
    }
  }

  Future<void> _loadCatalogue() async {
    try {
      final (fwa, sme) = await api.catalogue();
      if (fwa.isNotEmpty || sme.isNotEmpty) {
        state = state.copyWith(
          fwaPackages: fwa.isEmpty ? state.fwaPackages : fwa,
          smePackages: sme.isEmpty ? state.smePackages : sme,
        );
      }
    } catch (_) {}
  }

  Future<void> _loadToday(
    Map<String, dynamic> data, {
    List<TargetInfo>? targets,
    AppUser? user,
  }) async {
    final outlets = ((data['outlets'] as List?) ?? [])
        .map((e) => Outlet.fromJson(e as Map<String, dynamic>))
        .toList();
    if (outlets.isNotEmpty) await store.saveOutlets(outlets);
    final cachedOutlets = outlets.isEmpty ? await store.outlets() : outlets;
    final attendance = data['attendance'] as Map<String, dynamic>?;
    final serverVisits = ((data['visits'] as List?) ?? []).map((e) {
      final j = e as Map<String, dynamic>;
      return VisitRecord(
        syncId: j['syncId'] as String? ?? _uuid.v4(),
        outletId: (j['outletId'] as num?)?.toInt(),
        checkInAt:
            DateTime.tryParse(j['checkInAt'] as String? ?? '') ??
            DateTime.now(),
        checkOutAt: j['checkOutAt'] == null
            ? null
            : DateTime.tryParse(j['checkOutAt'] as String),
        outcome: j['outcome'] as String? ?? 'VISITED',
        productLine: j['productLine'] as String? ?? 'GENERAL',
        packageName: j['packageName'] as String?,
        saleAmount: (j['saleAmount'] as num?)?.toDouble(),
        notes: j['notes'] as String?,
        synced: true,
      );
    }).toList();
    final local = await store.visits();
    final byId = <String, VisitRecord>{
      for (final v in [...local, ...serverVisits]) v.syncId: v,
    };
    final merged = byId.values.toList()
      ..sort((a, b) => b.checkInAt.compareTo(a.checkInAt));
    final pending = await store.pendingVisits();
    state = state.copyWith(
      loading: false,
      user: user ?? state.user,
      outlets: cachedOutlets,
      visits: merged,
      checkedIn: attendance != null && attendance['checkedInAt'] != null,
      checkedOut: attendance != null && attendance['checkedOutAt'] != null,
      checkInAt: attendance?['checkedInAt'] == null
          ? null
          : DateTime.tryParse(attendance!['checkedInAt'] as String),
      clearCheckIn: attendance == null || attendance['checkedInAt'] == null,
      targets: targets ?? state.targets,
      pendingSync: pending.length,
      clearError: true,
    );
  }

  Future<void> _loadEarnings(int month, int year) async {
    try {
      final data = await api.earnings(month, year);
      final byLineRaw = data['byLine'] as Map<String, dynamic>? ?? {};
      state = state.copyWith(
        earningsByLine: {
          'FWA': (byLineRaw['FWA'] as num?)?.toDouble() ?? 0,
          'SME': (byLineRaw['SME'] as num?)?.toDouble() ?? 0,
          'LIPA': (byLineRaw['LIPA'] as num?)?.toDouble() ?? 0,
        },
        earningsEntries: ((data['entries'] as List?) ?? [])
            .map((e) => EarningEntry.fromJson(e as Map<String, dynamic>))
            .toList(),
        gaCount: (data['gaCount'] as num?)?.toInt() ?? 0,
        transportProjection:
            (data['transportProjection'] as num?)?.toInt() ?? 0,
        lipaQualified: (data['lipaQualified'] as num?)?.toInt() ?? 0,
        lipaNextBandAt: (data['lipaNextBandAt'] as num?)?.toInt(),
        clearLipaNextBand: data['lipaNextBandAt'] == null,
        earningsMonth: month,
        earningsYear: year,
        earningsFromApi: true,
      );
    } catch (_) {}
  }

  Future<void> loadEarnings(int month, int year) async {
    state = state.copyWith(loading: true, clearError: true);
    await _loadEarnings(month, year);
    state = state.copyWith(loading: false);
  }

  Future<({double? lat, double? lng, double? accuracy, String? warning})>
  _currentPosition() async {
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        return (
          lat: null,
          lng: null,
          accuracy: null,
          warning:
              'Location permission was not granted — check-in saved without GPS.',
        );
      }
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        return (
          lat: null,
          lng: null,
          accuracy: null,
          warning: 'Location services are off — check-in saved without GPS.',
        );
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 10),
        ),
      );
      return (
        lat: pos.latitude,
        lng: pos.longitude,
        accuracy: pos.accuracy,
        warning: null,
      );
    } catch (_) {
      return (
        lat: null,
        lng: null,
        accuracy: null,
        warning: 'Could not read GPS right now — check-in saved without GPS.',
      );
    }
  }

  Future<void> dayInOut({required bool dayIn, bool selfieTaken = false}) async {
    if (!_signedIn) return;
    state = state.copyWith(loading: true, clearError: true, clearNotice: true);
    final pos = await _currentPosition();
    try {
      await api.attendance(
        dayIn ? 'in' : 'out',
        pos.lat,
        pos.lng,
        pos.accuracy,
        selfieTaken,
      );
      if (dayIn) {
        await _startTracking();
      } else {
        await _syncPending();
        await bridge.stopTracking();
        await store.setKv('tracking_active', '0');
      }
      state = state.copyWith(
        checkedIn: dayIn ? true : state.checkedIn,
        checkedOut: !dayIn,
        checkInAt: dayIn ? DateTime.now() : state.checkInAt,
        loading: false,
        trackingActive: dayIn ? state.trackingActive : false,
        notice:
            pos.warning ??
            (dayIn
                ? 'Day in recorded. Route tracking is on in the background.'
                : 'Day out recorded.'),
      );
    } catch (_) {
      state = state.copyWith(
        loading: false,
        error:
            'Could not save attendance. You may be offline — your day plan is still available.',
      );
    }
  }

  /// Saves the visit locally, then tries to sync immediately.
  /// Returns true when the server accepted this visit (fully synced).
  Future<bool> submitVisit(VisitRecord visit) async {
    await store.putVisit(visit);
    final all = await store.visits();
    state = state.copyWith(
      visits: all,
      pendingSync: (await store.pendingVisits()).length,
      notice: 'Visit saved on this device.',
    );
    await _syncPending();
    final stillPending = await store.pendingVisits();
    return !stillPending.any((v) => v.syncId == visit.syncId);
  }

  Future<void> syncNow() async {
    state = state.copyWith(loading: true, clearError: true);
    await _syncPending();
    await refreshAll();
  }

  Future<void> _startTracking() async {
    // Do NOT request ACCESS_BACKGROUND_LOCATION here: on Android 11+ that
    // opens Settings and would block Day In. The foreground service started
    // from the foreground works with while-in-use permission; agents can
    // upgrade to "Allow all the time" from Profile settings if they want
    // tracking to also start while the app is already backgrounded.
    final started = await bridge.startTracking();
    await store.setKv('tracking_active', started ? '1' : '0');
    if (started) state = state.copyWith(trackingActive: true);
  }

  Future<void> _syncPending() async {
    if (_syncInFlight) return;
    _syncInFlight = true;
    try {
      await _syncPendingNow();
    } finally {
      _syncInFlight = false;
    }
  }

  Future<void> _syncPendingNow() async {
    final pending = await store.pendingVisits();
    final pingRaw = await bridge.readPingFileRaw();
    final pings = pingRaw.isEmpty
        ? const <Map<String, dynamic>>[]
        : await bridge.readPings();
    final validPings = pings
        .where(
          (p) =>
              p['lat'] != null && p['lng'] != null && p['capturedAt'] != null,
        )
        .toList();
    if (pending.isEmpty && validPings.isEmpty) {
      state = state.copyWith(pendingSync: 0);
      return;
    }
    try {
      final res = await api.syncVisits(pending, validPings);
      if (pending.isNotEmpty) {
        final acknowledged =
            (res['acceptedSyncIds'] as List?)?.whereType<String>().toSet() ??
            <String>{};
        await store.markVisitsSynced(
          pending
              .where((v) => acknowledged.contains(v.syncId))
              .map((v) => v.syncId),
        );
        // Upload each accepted visit's photos to the CRM (idempotent by photo key).
        for (final visit in pending.where(
          (v) => acknowledged.contains(v.syncId),
        )) {
          final toUpload = visit.pendingPhotoPaths;
          if (toUpload.isEmpty) continue;
          final uploaded = <String>[];
          for (final path in toUpload) {
            final index = visit.allPhotoPaths.indexOf(path);
            if (await api.uploadVisitPhoto(
              visit.syncId,
              '${visit.syncId}-$index',
              path,
            )) {
              uploaded.add(path);
            }
          }
          if (uploaded.isNotEmpty) {
            await store.markPhotosUploaded(visit.syncId, uploaded);
          }
        }
      }
      if (validPings.isNotEmpty) {
        await bridge.clearPings(pingRaw);
      }
      final remaining = await store.pendingVisits();
      final accepted = (res['accepted'] as num?)?.toInt() ?? pending.length;
      final pingsAccepted =
          (res['pingsAccepted'] as num?)?.toInt() ?? validPings.length;
      state = state.copyWith(
        pendingSync: remaining.length,
        notice: (accepted > 0 || pingsAccepted > 0)
            ? 'Synced ${accepted > 0 ? '$accepted visit(s) ' : ''}${pingsAccepted > 0 ? '$pingsAccepted GPS point(s)' : ''}to MEMA CRM.'
                  .trim()
            : null,
      );
    } catch (_) {
      state = state.copyWith(pendingSync: pending.length);
    }
  }

  String _errorMessage(DioException e, String fallback) {
    final data = e.response?.data;
    if (data is Map<String, dynamic> && data['error'] != null) {
      return data['error'].toString();
    }
    if (e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.connectionError) {
      return 'Cannot reach MEMA server. Check your connection and try again.';
    }
    return fallback;
  }

  Future<void> _loadSettings() async {
    try {
      final theme = await store.getKv('theme_mode');
      final locale = await store.getKv('locale_code');
      state = state.copyWith(
        themeMode: switch (theme) {
          'dark' => ThemeMode.dark,
          'system' => ThemeMode.system,
          _ => ThemeMode.light,
        },
        localeCode: locale == 'sw' ? 'sw' : 'en',
      );
    } catch (_) {}
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    state = state.copyWith(themeMode: mode);
    await store.setKv('theme_mode', mode.name);
  }

  Future<void> setLocale(String code) async {
    state = state.copyWith(localeCode: code == 'sw' ? 'sw' : 'en');
    await store.setKv('locale_code', code == 'sw' ? 'sw' : 'en');
  }

  /// Explicit server reachability check for Settings → Server connection.
  Future<void> checkConnection() async {
    if (!_signedIn) {
      state = state.copyWith(
        serverStatus: 'offline',
        serverCheckedAt: DateTime.now(),
      );
      return;
    }
    try {
      await api.me();
      state = state.copyWith(
        serverStatus: 'connected',
        serverCheckedAt: DateTime.now(),
        clearError: true,
      );
    } catch (_) {
      state = state.copyWith(
        serverStatus: 'offline',
        serverCheckedAt: DateTime.now(),
      );
    }
  }

  Future<void> clearMessages() async {
    state = state.copyWith(clearError: true, clearNotice: true);
  }
}

final storeProvider = Provider<LocalStore>((_) => LocalStore());
final apiProvider = Provider<ApiClient>((_) => ApiClient());
final rtmControllerProvider = StateNotifierProvider<RtmController, RtmState>((
  ref,
) {
  return RtmController(ref.watch(storeProvider), ref.watch(apiProvider));
});
