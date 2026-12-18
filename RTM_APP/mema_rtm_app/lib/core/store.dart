import 'dart:convert';

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:sqflite/sqflite.dart';

import 'models.dart';

/// Local offline-first store (sqflite). Outlets and visits are kept as JSON
/// payloads so the schema stays simple while the field workflow is offline.
class LocalStore {
  Database? _db;
  bool _failed = false;
  Database? _dataDb;
  String? _scope;

  /// Keep offline visits isolated per agent account. Legacy data is
  /// retained in mema_rtm.db, never attributed to an arbitrary new login.
  Future<void> useAccount(String scope) async {
    if (_scope == scope) return;
    await _dataDb?.close();
    _scope = scope;
    final dir = await getApplicationDocumentsDirectory();
    _dataDb = await openDatabase(
      p.join(
        dir.path,
        'mema_rtm_${scope.replaceAll(RegExp(r'[^a-zA-Z0-9_-]'), '_')}.db',
      ),
      version: 1,
      onCreate: (db, _) async {
        await db.execute(
          'CREATE TABLE outlets (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)',
        );
        await db.execute(
          'CREATE TABLE visits (sync_id TEXT PRIMARY KEY, payload TEXT NOT NULL, synced INTEGER NOT NULL DEFAULT 0)',
        );
      },
    );
  }

  Future<Database?> get db async {
    if (_db != null) return _db;
    if (_failed) return null;
    try {
      final dir = await getApplicationDocumentsDirectory();
      _db = await openDatabase(
        p.join(dir.path, 'mema_rtm.db'),
        version: 1,
        onCreate: (db, _) async {
          await db.execute('CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT)');
          await db.execute(
            'CREATE TABLE outlets (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)',
          );
          await db.execute(
            'CREATE TABLE visits (sync_id TEXT PRIMARY KEY, payload TEXT NOT NULL, synced INTEGER NOT NULL DEFAULT 0)',
          );
        },
      );
      return _db;
    } catch (_) {
      _failed = true;
      return null;
    }
  }

  Future<String?> getKv(String key) async {
    final database = await db;
    if (database == null) return null;
    final rows = await database.query(
      'kv',
      where: 'k = ?',
      whereArgs: [key],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return rows.first['v'] as String?;
  }

  Future<void> setKv(String key, String value) async {
    final database = await db;
    if (database == null) return;
    await database.insert('kv', {
      'k': key,
      'v': value,
    }, conflictAlgorithm: ConflictAlgorithm.replace);
  }

  Future<void> deleteKv(String key) async {
    final database = await db;
    if (database == null) return;
    await database.delete('kv', where: 'k = ?', whereArgs: [key]);
  }

  Future<List<Outlet>> outlets() async {
    final database = _dataDb;
    if (database == null) return [];
    final rows = await database.query('outlets', orderBy: 'id ASC');
    return rows
        .map(
          (r) => Outlet.fromJson(
            jsonDecode(r['payload'] as String) as Map<String, dynamic>,
          ),
        )
        .toList();
  }

  Future<void> saveOutlets(List<Outlet> outlets) async {
    final database = _dataDb;
    if (database == null) return;
    final batch = database.batch();
    for (final o in outlets) {
      batch.insert('outlets', {
        'id': o.id,
        'payload': jsonEncode(o.toJson()),
      }, conflictAlgorithm: ConflictAlgorithm.replace);
    }
    await batch.commit(noResult: true);
  }

  Future<List<VisitRecord>> visits() async {
    final database = _dataDb;
    if (database == null) return [];
    final rows = await database.query('visits', orderBy: 'rowid DESC');
    return rows
        .map(
          (r) => VisitRecord.fromJson(
            jsonDecode(r['payload'] as String) as Map<String, dynamic>,
          ),
        )
        .toList();
  }

  Future<void> putVisit(VisitRecord visit) async {
    final database = _dataDb;
    if (database == null) throw StateError('Offline storage is not available');
    await database.insert('visits', {
      'sync_id': visit.syncId,
      'payload': jsonEncode(visit.toJson()),
      'synced': visit.synced ? 1 : 0,
    }, conflictAlgorithm: ConflictAlgorithm.replace);
  }

  Future<List<VisitRecord>> pendingVisits() async {
    final all = await visits();
    return all.where((v) => !v.synced).toList();
  }

  Future<void> markVisitsSynced(Iterable<String> syncIds) async {
    final database = _dataDb;
    if (database == null) return;
    for (final id in syncIds) {
      final rows = await database.query(
        'visits',
        where: 'sync_id = ?',
        whereArgs: [id],
        limit: 1,
      );
      if (rows.isEmpty) continue;
      final visit = VisitRecord.fromJson(
        jsonDecode(rows.first['payload'] as String) as Map<String, dynamic>,
      ).copyWith(synced: true);
      await database.update(
        'visits',
        {'payload': jsonEncode(visit.toJson()), 'synced': 1},
        where: 'sync_id = ?',
        whereArgs: [id],
      );
    }
  }

  Future<void> markPhotosUploaded(String syncId, Iterable<String> paths) async {
    final database = _dataDb;
    if (database == null) return;
    final rows = await database.query(
      'visits',
      where: 'sync_id = ?',
      whereArgs: [syncId],
      limit: 1,
    );
    if (rows.isEmpty) return;
    final current = VisitRecord.fromJson(
      jsonDecode(rows.first['payload'] as String) as Map<String, dynamic>,
    );
    final updated = current.copyWith(
      uploadedPhotoPaths: {...current.uploadedPhotoPaths, ...paths}.toList(),
    );
    await database.update(
      'visits',
      {'payload': jsonEncode(updated.toJson())},
      where: 'sync_id = ?',
      whereArgs: [syncId],
    );
  }
}
