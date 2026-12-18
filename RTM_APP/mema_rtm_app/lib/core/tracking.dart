import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

/// Bridge to the native background location service + share intents
/// (see MainActivity.kt / RtmLocationService.kt in android/).
class NativeBridge {
  static const MethodChannel _channel = MethodChannel('tz.co.mema.rtm/native');

  Future<bool> startTracking() async {
    try {
      return await _channel.invokeMethod<bool>('startTracking') ?? false;
    } catch (_) {
      return false;
    }
  }

  Future<bool> stopTracking() async {
    try {
      return await _channel.invokeMethod<bool>('stopTracking') ?? false;
    } catch (_) {
      return false;
    }
  }

  Future<bool> isTracking() async {
    try {
      return await _channel.invokeMethod<bool>('isTracking') ?? false;
    } catch (_) {
      return false;
    }
  }

  Future<void> shareText(String text) async {
    try {
      await _channel.invokeMethod<void>('shareText', {'text': text});
    } catch (_) {}
  }

  /// Shared content received while the app was killed: {text, files:[paths]}.
  Future<Map<String, dynamic>?> getInitialShare() async {
    try {
      final raw = await _channel.invokeMethod<Map<dynamic, dynamic>>(
        'getInitialShare',
      );
      if (raw == null) return null;
      return _normalizeShare(raw);
    } catch (_) {
      return null;
    }
  }

  void setShareHandler(void Function(Map<String, dynamic> share) onShare) {
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'onShareReceived' && call.arguments is Map) {
        onShare(_normalizeShare(call.arguments as Map<dynamic, dynamic>));
      }
    });
  }

  Map<String, dynamic> _normalizeShare(Map<dynamic, dynamic> raw) {
    final files = ((raw['files'] as List?) ?? [])
        .map((e) => e.toString())
        .toList();
    return {'text': raw['text']?.toString(), 'files': files};
  }

  Future<File?> _pingFile() async {
    try {
      final dir = await getApplicationCacheDirectory();
      return File('${dir.path}/rtm-pings.jsonl');
    } catch (_) {
      return null;
    }
  }

  /// Reads buffered background pings (oldest first) without clearing them.
  Future<List<Map<String, dynamic>>> readPings() async {
    final file = await _pingFile();
    if (file == null || !await file.exists()) return [];
    try {
      final content = await file.readAsString();
      final out = <Map<String, dynamic>>[];
      for (final line in content.split('\n')) {
        final trimmed = line.trim();
        if (trimmed.isEmpty) continue;
        try {
          final j = jsonDecode(trimmed) as Map<String, dynamic>;
          final t =
              (j['t'] as num?)?.toInt() ??
              DateTime.now().millisecondsSinceEpoch;
          out.add({
            'syncId': 'bg-$t-${j['lat']}-${j['lng']}',
            'lat': (j['lat'] as num?)?.toDouble(),
            'lng': (j['lng'] as num?)?.toDouble(),
            'accuracy': (j['accuracy'] as num?)?.toDouble(),
            'capturedAt': DateTime.fromMillisecondsSinceEpoch(
              t,
              isUtc: true,
            ).toIso8601String(),
          });
        } catch (_) {}
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  /// Clears pings that were included in [syncedContent] (best-effort rotation).
  Future<void> clearPings(String syncedContent) async {
    final file = await _pingFile();
    if (file == null || !await file.exists()) return;
    try {
      final current = await file.readAsString();
      if (current == syncedContent) {
        await file.writeAsString('');
      } else if (current.startsWith(syncedContent)) {
        await file.writeAsString(current.substring(syncedContent.length));
      }
      // If the service appended in between unexpectedly, keep the file as-is
      // and let the next sync dedupe by syncId.
    } catch (_) {}
  }

  Future<String> readPingFileRaw() async {
    final file = await _pingFile();
    if (file == null || !await file.exists()) return '';
    try {
      return await file.readAsString();
    } catch (_) {
      return '';
    }
  }
}
