import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/models.dart';
import '../main.dart' show finTeal, finTealDark, finMint, finGold;
import '../state/app_state.dart';
import 'common.dart';

Color _productColor(String product) => switch (product.toUpperCase()) {
  'FWA' => finTeal,
  'SME' => const Color(0xFF7A5A12),
  'LIPA' => const Color(0xFF5B4A8A),
  _ => finTeal,
};

Color _typeColor(String type) => switch (type.toUpperCase()) {
  'SME' => const Color(0xFF2563EB),
  'LIPA_AGENT' => const Color(0xFF7C3AED),
  'INSTITUTION' => const Color(0xFFD97706),
  _ => finTeal,
};

class WorkPlanScreen extends ConsumerWidget {
  const WorkPlanScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final visitedIds = state.visits
        .map((v) => v.outletId)
        .whereType<int>()
        .toSet();
    final totalOutlets = state.outlets.length;
    final visitedToday = state.outlets
        .where((o) => visitedIds.contains(o.id))
        .length;
    final progress = totalOutlets == 0
        ? 0.0
        : (visitedToday / totalOutlets).clamp(0.0, 1.0);

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () => ref.read(rtmControllerProvider.notifier).refreshAll(),
        child: ListView(
          padding: const EdgeInsets.only(bottom: 110),
          children: [
            PageHeader(
              title: state.tr(
                'Today\u2019s work plan',
                'Mpango wa kazi wa leo',
              ),
              subtitle: '$visitedToday of $totalOutlets outlets visited',
              gradientColors: const [Color(0xFFCBE8C2), Color(0xFFE9F3DF)],
              foreground: finTealDark,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        state.tr('Today\u2019s progress', 'Maendeleo ya leo'),
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: finTealDark.withValues(alpha: 0.8),
                        ),
                      ),
                      Text(
                        '${(progress * 100).round()}%',
                        style: const TextStyle(
                          color: finGold,
                          fontWeight: FontWeight.w800,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  CapsuleProgress(
                    value: progress,
                    color: finGold,
                    trackColor: finTeal.withValues(alpha: 0.18),
                  ),
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    onPressed: state.aiBusy
                        ? null
                        : () => ref
                              .read(rtmControllerProvider.notifier)
                              .generateAiPlan(),
                    icon: state.aiBusy
                        ? const SizedBox(
                            height: 18,
                            width: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: finTealDark,
                            ),
                          )
                        : const Icon(Icons.auto_awesome),
                    label: Text(
                      state.aiBusy
                          ? 'Building your plan\u2026'
                          : 'Build my AI work plan',
                    ),
                    style: FilledButton.styleFrom(
                      backgroundColor: finGold,
                      foregroundColor: finTealDark,
                      elevation: 2,
                      shadowColor: finTeal.withValues(alpha: 0.35),
                      minimumSize: const Size.fromHeight(48),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Uses your current position to find nearby businesses likely to need FWA, SME Combo or Lipa, ordered as a route.',
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: finTealDark.withValues(alpha: 0.8),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (state.aiPlan.isNotEmpty) ...[
                    SectionTitle(
                      'AI work plan (${state.aiSource ?? 'AI'})',
                      trailing: Text(
                        '${state.aiPlan.length} stops',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                    ...state.aiPlan.asMap().entries.map((e) {
                      final stop = e.value;
                      Outlet? outlet;
                      if (stop.outletId != null) {
                        for (final o in state.outlets) {
                          if (o.id == stop.outletId) outlet = o;
                        }
                      }
                      final outletLocal = outlet;
                      final visited =
                          outletLocal != null &&
                          visitedIds.contains(outletLocal.id);
                      return StaggerItem(
                        index: (e.key % 8) + 1,
                        child: Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Card(
                            child: InkWell(
                              borderRadius: BorderRadius.circular(24),
                              onTap: outletLocal == null
                                  ? null
                                  : () => context.push(
                                      '/outlet/${outletLocal.id}',
                                    ),
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    CircleAvatar(
                                      backgroundColor: visited
                                          ? const Color(0xFF059669)
                                          : _typeColor(stop.suggestedProduct),
                                      child: Text(
                                        visited ? '✓' : '${e.key + 1}',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            stop.name,
                                            style: theme.textTheme.titleSmall
                                                ?.copyWith(
                                                  fontWeight: FontWeight.w800,
                                                ),
                                          ),
                                          const SizedBox(height: 4),
                                          Wrap(
                                            spacing: 6,
                                            runSpacing: 4,
                                            children: [
                                              Chip(
                                                label: Text(
                                                  stop.suggestedProduct,
                                                ),
                                                visualDensity:
                                                    VisualDensity.compact,
                                                backgroundColor: _productColor(
                                                  stop.suggestedProduct,
                                                ).withValues(alpha: 0.14),
                                                side: BorderSide.none,
                                              ),
                                              Chip(
                                                label: Text(
                                                  '${stop.relevanceScore}% match',
                                                ),
                                                visualDensity:
                                                    VisualDensity.compact,
                                                side: BorderSide.none,
                                              ),
                                              if (stop.distanceKm != null)
                                                Chip(
                                                  label: Text(
                                                    '${stop.distanceKm!.toStringAsFixed(1)} km',
                                                  ),
                                                  visualDensity:
                                                      VisualDensity.compact,
                                                  side: BorderSide.none,
                                                ),
                                            ],
                                          ),
                                          if (stop.reason.isNotEmpty) ...[
                                            const SizedBox(height: 6),
                                            Text(
                                              stop.reason,
                                              style: theme.textTheme.bodySmall
                                                  ?.copyWith(
                                                    color: theme
                                                        .colorScheme
                                                        .onSurfaceVariant,
                                                  ),
                                            ),
                                          ],
                                          if (stop.address != null &&
                                              stop.address!.isNotEmpty)
                                            Text(
                                              stop.address!,
                                              style: theme.textTheme.bodySmall
                                                  ?.copyWith(
                                                    color: theme
                                                        .colorScheme
                                                        .onSurfaceVariant,
                                                  ),
                                            ),
                                          if (stop.phone != null &&
                                              stop.phone!.isNotEmpty) ...[
                                            const SizedBox(height: 4),
                                            Row(
                                              children: [
                                                const Icon(
                                                  Icons.phone_outlined,
                                                  size: 16,
                                                  color: finTeal,
                                                ),
                                                const SizedBox(width: 6),
                                                Expanded(
                                                  child: Text(
                                                    stop.phone!,
                                                    style: theme
                                                        .textTheme
                                                        .bodySmall
                                                        ?.copyWith(
                                                          fontWeight:
                                                              FontWeight.w600,
                                                        ),
                                                  ),
                                                ),
                                                IconButton(
                                                  tooltip: 'Call ${stop.name}',
                                                  icon: const Icon(
                                                    Icons.call_outlined,
                                                    color: finTeal,
                                                    size: 20,
                                                  ),
                                                  onPressed: () => launchUrl(
                                                    Uri.parse(
                                                      'tel:${stop.phone}',
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                    if (outlet != null)
                                      Column(
                                        children: [
                                          IconButton(
                                            tooltip: 'Route on map',
                                            icon: const Icon(
                                              Icons.route_outlined,
                                              color: finTeal,
                                            ),
                                            onPressed: () => context.push(
                                              '/map/${outletLocal!.id}',
                                            ),
                                          ),
                                          Icon(
                                            visited
                                                ? Icons.check_circle
                                                : Icons.chevron_right,
                                            color: visited
                                                ? finTeal
                                                : theme.colorScheme.outline,
                                          ),
                                        ],
                                      ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }),
                  ],
                  const SectionTitle('Assigned outlets'),
                  if (state.outlets.isEmpty)
                    const Card(
                      child: EmptyState(
                        icon: Icons.route_outlined,
                        title: 'No outlets assigned yet',
                        subtitle:
                            'Ask your supervisor to assign outlets in the CRM, or build an AI work plan above.',
                      ),
                    )
                  else
                    ...state.outlets.asMap().entries.map((e) {
                      final outlet = e.value;
                      final visited = visitedIds.contains(outlet.id);
                      return StaggerItem(
                        index: (e.key % 8) + 1,
                        child: Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Card(
                            child: InkWell(
                              borderRadius: BorderRadius.circular(24),
                              onTap: () => context.push('/outlet/${outlet.id}'),
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Row(
                                  children: [
                                    CircleAvatar(
                                      backgroundColor: visited
                                          ? const Color(0xFF059669)
                                          : _typeColor(outlet.type),
                                      child: Icon(
                                        visited
                                            ? Icons.check
                                            : Icons.storefront_outlined,
                                        color: Colors.white,
                                        size: 20,
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            outlet.name,
                                            style: theme.textTheme.titleSmall
                                                ?.copyWith(
                                                  fontWeight: FontWeight.w800,
                                                ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            [
                                                  outlet.displayType,
                                                  outlet.locationLabel,
                                                ]
                                                .where((s) => s.isNotEmpty)
                                                .join(' · '),
                                            style: theme.textTheme.bodySmall
                                                ?.copyWith(
                                                  color: theme
                                                      .colorScheme
                                                      .onSurfaceVariant,
                                                ),
                                          ),
                                          if (outlet.tillNumber != null)
                                            Text(
                                              'Till ${outlet.tillNumber}',
                                              style: theme.textTheme.bodySmall
                                                  ?.copyWith(
                                                    color: theme
                                                        .colorScheme
                                                        .onSurfaceVariant,
                                                  ),
                                            ),
                                          if (outlet.visitedByOtherAgentName !=
                                              null) ...[
                                            const SizedBox(height: 4),
                                            Align(
                                              alignment: Alignment.centerLeft,
                                              child: Chip(
                                                avatar: const Icon(
                                                  Icons.how_to_reg_outlined,
                                                  size: 14,
                                                ),
                                                label: Text(
                                                  '${state.tr('Visited by', 'Imetumiwa na')} ${outlet.visitedByOtherAgentName}',
                                                ),
                                                visualDensity:
                                                    VisualDensity.compact,
                                                backgroundColor: const Color(
                                                  0xFF7C3AED,
                                                ).withValues(alpha: 0.12),
                                                side: BorderSide.none,
                                              ),
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      tooltip: 'Route on map',
                                      icon: const Icon(
                                        Icons.route_outlined,
                                        color: finTeal,
                                      ),
                                      onPressed: outlet.lat == null
                                          ? null
                                          : () => context.push(
                                              '/map/${outlet.id}',
                                            ),
                                    ),
                                    Icon(
                                      visited
                                          ? Icons.check_circle
                                          : Icons.chevron_right,
                                      color: visited
                                          ? finTeal
                                          : theme.colorScheme.outline,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// In-app route map: agent position (teal dot), today's customer (red pin),
/// and a driving route line between them (OSRM; straight line fallback).
/// "Navigate in Google Maps" hands the same route to Google Maps directions.
class OutletMapScreen extends ConsumerStatefulWidget {
  final int outletId;
  const OutletMapScreen({super.key, required this.outletId});

  @override
  ConsumerState<OutletMapScreen> createState() => _OutletMapScreenState();
}

class _OutletMapScreenState extends ConsumerState<OutletMapScreen> {
  LatLng? _agent;
  List<LatLng> _route = const [];
  String _routeNote = 'Finding your position…';
  bool _loadingRoute = true;
  StreamSubscription<Position>? _positionSub;
  bool _routing = false;
  double? _distanceM;

  Outlet? _outlet(RtmState state) {
    for (final o in state.outlets) {
      if (o.id == widget.outletId) return o;
    }
    return null;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _positionSub?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    final state = ref.read(rtmControllerProvider);
    final outlet = _outlet(state);
    if (outlet?.lat == null || outlet?.lng == null) return;

    LatLng? agent;
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        if (mounted) {
          setState(() {
            _routeNote =
                'Location permission off — showing the customer pin only. Turn on location to draw the route from you.';
            _loadingRoute = false;
          });
        }
        return;
      }
      if (!await Geolocator.isLocationServiceEnabled()) {
        if (mounted) {
          setState(() {
            _routeNote =
                'Location services are off — showing the customer pin only.';
            _loadingRoute = false;
          });
        }
        return;
      }
      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 10),
        ),
      );
      agent = LatLng(pos.latitude, pos.longitude);
    } catch (_) {
      agent = null;
    }
    if (!mounted) return;
    final dest = LatLng(outlet!.lat!, outlet.lng!);
    setState(() {
      _agent = agent;
      _distanceM = agent == null
          ? null
          : Geolocator.distanceBetween(
              agent.latitude,
              agent.longitude,
              dest.latitude,
              dest.longitude,
            );
      _routeNote = agent == null
          ? 'Could not read your GPS — showing the customer pin only.'
          : 'Loading driving route…';
    });
    if (agent == null) {
      setState(() {
        _route = [dest];
        _loadingRoute = false;
      });
      return;
    }
    await _refreshRoute(agent, dest);
    _startLiveTracking(dest);
  }

  /// Live tracking: as the agent moves, the marker, remaining distance and
  /// (periodically) the driving route update so the destination approach is
  /// always visible.
  void _startLiveTracking(LatLng dest) {
    _positionSub?.cancel();
    try {
      _positionSub =
          Geolocator.getPositionStream(
            locationSettings: const LocationSettings(
              accuracy: LocationAccuracy.high,
              distanceFilter: 20,
            ),
          ).listen((pos) {
            if (!mounted) return;
            final next = LatLng(pos.latitude, pos.longitude);
            final dist = Geolocator.distanceBetween(
              next.latitude,
              next.longitude,
              dest.latitude,
              dest.longitude,
            );
            final movedFar =
                _agent == null ||
                Geolocator.distanceBetween(
                      _agent!.latitude,
                      _agent!.longitude,
                      next.latitude,
                      next.longitude,
                    ) >
                    60;
            setState(() {
              _agent = next;
              _distanceM = dist;
              if (dist < 120) {
                _routeNote = 'You are close — destination ahead.';
              }
            });
            if (movedFar) _refreshRoute(next, dest);
          }, onError: (_) {});
    } catch (_) {
      // Live stream unavailable — the initial route still shows.
    }
  }

  Future<void> _refreshRoute(LatLng agent, LatLng dest) async {
    if (_routing) return;
    _routing = true;
    List<LatLng> route = [agent, dest];
    var note = 'Straight-line route (road directions unavailable offline).';
    double? roadMeters;
    try {
      final dio = Dio(
        BaseOptions(
          connectTimeout: const Duration(seconds: 8),
          receiveTimeout: const Duration(seconds: 12),
        ),
      );
      final res = await dio.get(
        'https://router.project-osrm.org/route/v1/driving/${agent.longitude},${agent.latitude};${dest.longitude},${dest.latitude}',
        queryParameters: {'overview': 'full', 'geometries': 'geojson'},
      );
      final data = res.data as Map<String, dynamic>;
      final routes = (data['routes'] as List?) ?? [];
      if (routes.isNotEmpty) {
        final geometry =
            ((routes.first as Map<String, dynamic>)['geometry']
                as Map<String, dynamic>?) ??
            {};
        final coords = (geometry['coordinates'] as List?) ?? [];
        final parsed = coords
            .map((c) => (c as List).map((v) => (v as num).toDouble()).toList())
            .where((c) => c.length >= 2)
            .map((c) => LatLng(c[1], c[0]))
            .toList();
        if (parsed.length >= 2) {
          route = parsed;
          roadMeters =
              (((routes.first as Map<String, dynamic>)['distance'] as num?) ??
                      0)
                  .toDouble();
        }
      }
    } catch (_) {
      // keep straight-line fallback + note
    }
    _routing = false;
    if (!mounted) return;
    final outlet = _outlet(ref.read(rtmControllerProvider));
    final straight = Geolocator.distanceBetween(
      agent.latitude,
      agent.longitude,
      dest.latitude,
      dest.longitude,
    );
    setState(() {
      _route = route;
      _distanceM = roadMeters ?? straight;
      _routeNote = straight < 120
          ? 'You are close — destination ahead.'
          : roadMeters != null
          ? 'Driving route · ${(roadMeters / 1000).toStringAsFixed(1)} km to ${outlet?.name ?? 'customer'}.'
          : note;
      _loadingRoute = false;
    });
  }

  Future<void> _openGoogleDirections(Outlet outlet) async {
    final origin = _agent == null
        ? ''
        : '&origin=${_agent!.latitude},${_agent!.longitude}';
    final url = Uri.parse(
      'https://www.google.com/maps/dir/?api=1$origin&destination=${outlet.lat},${outlet.lng}&travelmode=driving',
    );
    final ok = await launchUrl(url, mode: LaunchMode.externalApplication);
    if (!ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not open Google Maps on this phone.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final outlet = _outlet(state);
    if (outlet == null || outlet.lat == null || outlet.lng == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const EmptyState(
          icon: Icons.location_off_outlined,
          title: 'No map location for this outlet',
        ),
      );
    }
    final dest = LatLng(outlet.lat!, outlet.lng!);
    final center = _agent == null
        ? dest
        : LatLng(
            (_agent!.latitude + dest.latitude) / 2,
            (_agent!.longitude + dest.longitude) / 2,
          );
    final visitedIds = state.visits
        .map((v) => v.outletId)
        .whereType<int>()
        .toSet();
    final distLabel = _distanceM == null
        ? ''
        : _distanceM! < 1000
        ? '${_distanceM!.round()} m'
        : '${(_distanceM! / 1000).toStringAsFixed(1)} km';

    return Scaffold(
      appBar: AppBar(title: Text(outlet.name, overflow: TextOverflow.ellipsis)),
      body: Stack(
        children: [
          Positioned.fill(
            child: FlutterMap(
              options: MapOptions(
                initialCenter: center,
                initialZoom: _agent == null ? 15 : 13,
                initialCameraFit: _agent == null
                    ? null
                    : CameraFit.bounds(
                        bounds: LatLngBounds.fromPoints([_agent!, dest]),
                        padding: const EdgeInsets.fromLTRB(48, 64, 48, 330),
                      ),
                minZoom: 3,
                maxZoom: 19,
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'tz.co.mema.rtm',
                ),
                if (_route.length >= 2)
                  PolylineLayer(
                    polylines: [
                      Polyline(
                        points: _route,
                        strokeWidth: 5,
                        color: finTeal,
                        borderColor: Colors.white,
                        borderStrokeWidth: 2,
                      ),
                    ],
                  ),
                MarkerLayer(
                  markers: [
                    Marker(
                      point: dest,
                      width: 48,
                      height: 56,
                      alignment: Alignment.topCenter,
                      child: Tooltip(
                        message: outlet.name,
                        child: Icon(
                          Icons.location_on,
                          color: outlet.visitedByOtherAgentName != null
                              ? const Color(0xFF7C3AED)
                              : const Color(0xFFE60000),
                          size: 44,
                        ),
                      ),
                    ),
                    if (_agent != null)
                      Marker(
                        point: _agent!,
                        width: 36,
                        height: 36,
                        child: Container(
                          decoration: BoxDecoration(
                            color: finTeal,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 3),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.25),
                                blurRadius: 6,
                              ),
                            ],
                          ),
                          child: const Icon(
                            Icons.person,
                            color: Colors.white,
                            size: 18,
                          ),
                        ),
                      ),
                    for (final o in state.outlets)
                      if (o.id != outlet.id &&
                          o.lat != null &&
                          o.lng != null &&
                          (visitedIds.contains(o.id) ||
                              o.visitedByOtherAgentName != null))
                        Marker(
                          point: LatLng(o.lat!, o.lng!),
                          width: 34,
                          height: 34,
                          child: Tooltip(
                            message: visitedIds.contains(o.id)
                                ? '${o.name} — visited by you'
                                : '${o.name} — visited by ${o.visitedByOtherAgentName}',
                            child: Container(
                              decoration: BoxDecoration(
                                color: visitedIds.contains(o.id)
                                    ? finTeal
                                    : const Color(0xFF7C3AED),
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: Colors.white,
                                  width: 2,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.25),
                                    blurRadius: 5,
                                  ),
                                ],
                              ),
                              child: Icon(
                                visitedIds.contains(o.id)
                                    ? Icons.check
                                    : Icons.how_to_reg_outlined,
                                color: Colors.white,
                                size: 16,
                              ),
                            ),
                          ),
                        ),
                  ],
                ),
                SimpleAttributionLayer.singleLink(
                  text: '© OpenStreetMap contributors',
                  onTap: () => launchUrl(
                    Uri.parse('https://www.openstreetmap.org/copyright'),
                  ),
                ),
              ],
            ),
          ),
          Positioned(
            top: 12,
            left: 16,
            right: 16,
            child: Material(
              color: scheme.surface,
              elevation: 3,
              shadowColor: Colors.black.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(999),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 10,
                ),
                child: Row(
                  children: [
                    const Icon(Icons.route_outlined, color: finTeal, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        _routeNote,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (_loadingRoute)
                      const SizedBox(
                        height: 18,
                        width: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: finTeal,
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: Container(
              decoration: BoxDecoration(
                color: scheme.surface,
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(28),
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.18),
                    blurRadius: 20,
                    offset: const Offset(0, -6),
                  ),
                ],
              ),
              padding: EdgeInsets.fromLTRB(
                20,
                10,
                20,
                MediaQuery.of(context).padding.bottom + 16,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 44,
                      height: 4,
                      decoration: BoxDecoration(
                        color: scheme.outlineVariant,
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              outlet.name,
                              style: theme.textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              [
                                outlet.displayType,
                                outlet.address ?? outlet.locationLabel,
                              ].where((s) => s.isNotEmpty).join(' · '),
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (_distanceM != null)
                        Chip(
                          avatar: const Icon(Icons.near_me_outlined, size: 14),
                          label: Text(
                            _distanceM! < 120
                                ? state.tr('Arrived nearby', 'Umefika karibu')
                                : '$distLabel ${state.tr('away', 'mbali')}',
                          ),
                          visualDensity: VisualDensity.compact,
                        ),
                    ],
                  ),
                  if (outlet.visitedByOtherAgentName != null) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(
                          Icons.how_to_reg_outlined,
                          size: 16,
                          color: Color(0xFF7C3AED),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            '${state.tr('Already visited by', 'Imetumiwa na')} ${outlet.visitedByOtherAgentName} — ${state.tr('avoid a duplicate visit', 'epuka kutembelea tena')}',
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: const Color(0xFF7C3AED),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton.icon(
                          onPressed: () => _openGoogleDirections(outlet),
                          icon: const Icon(Icons.navigation_outlined),
                          label: const Text('Navigate · Google Maps'),
                          style: FilledButton.styleFrom(
                            backgroundColor: finGold,
                            foregroundColor: finTealDark,
                            elevation: 2,
                            shadowColor: finTeal.withValues(alpha: 0.35),
                            minimumSize: const Size.fromHeight(50),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton.icon(
                          onPressed: () =>
                              context.push('/visit', extra: outlet),
                          icon: const Icon(Icons.place_outlined),
                          label: const Text('Record visit'),
                          style: FilledButton.styleFrom(
                            elevation: 2,
                            shadowColor: finTeal.withValues(alpha: 0.35),
                            minimumSize: const Size.fromHeight(50),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class OutletDetailScreen extends ConsumerWidget {
  final int outletId;
  const OutletDetailScreen({super.key, required this.outletId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    Outlet? outlet;
    for (final o in state.outlets) {
      if (o.id == outletId) outlet = o;
    }
    if (outlet == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const EmptyState(
          icon: Icons.storefront_outlined,
          title: 'Outlet not found',
        ),
      );
    }
    final o = outlet;
    final outletVisits = state.visits.where((v) => v.outletId == o.id).toList();
    // AI reason when this outlet came from today's AI plan.
    AiPlanStop? aiStop;
    for (final s in state.aiPlan) {
      if (s.outletId == o.id) aiStop = s;
    }
    return Scaffold(
      appBar: AppBar(title: Text(o.name, overflow: TextOverflow.ellipsis)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [finTeal, finTealDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(28),
            ),
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.storefront_outlined, color: finGold, size: 36),
                const SizedBox(height: 10),
                Text(
                  o.name,
                  style: theme.textTheme.titleLarge?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '${o.displayType} · ${o.locationLabel}',
                  style: const TextStyle(color: finMint),
                ),
                if (o.address != null && o.address!.isNotEmpty)
                  Text(o.address!, style: const TextStyle(color: finMint)),
                if (aiStop != null) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Icon(
                          Icons.auto_awesome,
                          color: finGold,
                          size: 18,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'AI suggests ${aiStop.suggestedProduct} · ${aiStop.relevanceScore}% match — ${aiStop.reason}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (o.visitedByOtherAgentName != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFF7C3AED).withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.how_to_reg_outlined,
                    color: Color(0xFF7C3AED),
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '${state.tr('Already visited by', 'Imetumiwa na')} ${o.visitedByOtherAgentName}'
                      '${o.visitedByOtherAgentAt == null ? '' : ' · ${DateFormat('d MMM yyyy').format(o.visitedByOtherAgentAt!)}'}. '
                      '${state.tr('Avoid a duplicate visit — coordinate with that agent or your supervisor first.', 'Epuka kutembelea tena — wasiliana na wakala huyo au msimamizi wako kwanza.')}',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (o.lat != null && o.lng != null) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: () => context.push('/map/${o.id}'),
              icon: const Icon(Icons.route_outlined),
              label: const Text('Route on map · red pin · directions'),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size.fromHeight(48),
              ),
            ),
          ],
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Outlet details',
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 10),
                  _row(context, Icons.phone_outlined, 'Phone', o.phone ?? '—'),
                  _row(
                    context,
                    Icons.qr_code_outlined,
                    'Merchant code',
                    o.merchantCode ?? '—',
                  ),
                  _row(
                    context,
                    Icons.point_of_sale_outlined,
                    'Till number',
                    o.tillNumber ?? '—',
                  ),
                  _row(
                    context,
                    Icons.location_on_outlined,
                    'GPS',
                    o.lat == null
                        ? 'Not captured'
                        : '${o.lat!.toStringAsFixed(5)}, ${o.lng!.toStringAsFixed(5)}',
                  ),
                ],
              ),
            ),
          ),
          const SectionTitle('Record this visit'),
          FilledButton.icon(
            onPressed: () => context.push('/visit', extra: o),
            icon: const Icon(Icons.place_outlined),
            label: const Text('Check in & record visit'),
            style: FilledButton.styleFrom(
              minimumSize: const Size.fromHeight(52),
            ),
          ),
          const SectionTitle('Visits today'),
          if (outletVisits.isEmpty)
            const Card(
              child: EmptyState(
                icon: Icons.history_outlined,
                title: 'No visits yet today',
                subtitle:
                    'Your completed visits at this outlet will appear here.',
              ),
            )
          else
            Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  children: [
                    for (var i = 0; i < outletVisits.length; i++) ...[
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Column(
                            children: [
                              Container(
                                width: 26,
                                height: 26,
                                decoration: BoxDecoration(
                                  color: outletVisits[i].synced
                                      ? const Color(0xFF059669)
                                      : theme.colorScheme.outline,
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  outletVisits[i].synced
                                      ? Icons.check
                                      : Icons.schedule,
                                  size: 14,
                                  color: Colors.white,
                                ),
                              ),
                              if (i < outletVisits.length - 1)
                                Container(
                                  width: 2,
                                  height: 34,
                                  color: theme.colorScheme.outlineVariant,
                                ),
                            ],
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '${outletVisits[i].productLine} · ${outletVisits[i].outcome}',
                                  style: theme.textTheme.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '${outletVisits[i].checkInAt.hour.toString().padLeft(2, '0')}:${outletVisits[i].checkInAt.minute.toString().padLeft(2, '0')}'
                                  '${outletVisits[i].packageName != null ? ' · ${outletVisits[i].packageName}' : ''}'
                                  '${outletVisits[i].synced ? ' · Synced' : ' · Pending upload'}',
                                  style: theme.textTheme.bodySmall?.copyWith(
                                    color: theme.colorScheme.onSurfaceVariant,
                                  ),
                                ),
                                if (outletVisits[i].notes != null &&
                                    outletVisits[i].notes!.isNotEmpty) ...[
                                  const SizedBox(height: 2),
                                  Text(
                                    outletVisits[i].notes!,
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                          if (outletVisits[i].saleAmount != null)
                            Text(
                              'TSh ${outletVisits[i].saleAmount!.toStringAsFixed(0)}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _row(BuildContext context, IconData icon, String label, String value) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, size: 18, color: theme.colorScheme.onSurfaceVariant),
          const SizedBox(width: 10),
          SizedBox(
            width: 110,
            child: Text(
              label,
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: theme.textTheme.bodyMedium?.copyWith(
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
