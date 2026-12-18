import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../core/models.dart';
import '../state/app_state.dart';
import 'common.dart';

Color _lineColor(String line) => switch (line.toUpperCase()) {
  'FWA' => const Color(0xFF1B4A42),
  'SME' => const Color(0xFF2563EB),
  'LIPA' => const Color(0xFF7C3AED),
  _ => const Color(0xFF64748B),
};

class ReportsScreen extends ConsumerStatefulWidget {
  const ReportsScreen({super.key});
  @override
  ConsumerState<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends ConsumerState<ReportsScreen> {
  String _line = 'ALL';
  List<VisitRecord> _local = [];
  List<Map<String, dynamic>> _remote = [], _merchants = [];
  bool _busy = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    Future.microtask(_load);
  }

  Future<void> _load() async {
    if (!mounted) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final controller = ref.read(rtmControllerProvider.notifier);
    try {
      final local = await controller.store.visits();
      if (!mounted) return;
      setState(() => _local = local);
      {
        final response = await controller.api.dio.get('/api/mobile/reports');
        final data = response.data as Map<String, dynamic>;
        if (!mounted) return;
        setState(() {
          _remote = (data['visits'] as List).cast<Map<String, dynamic>>();
          _merchants = (data['merchants'] as List).cast<Map<String, dynamic>>();
        });
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => _error =
              'Server reports unavailable. Device records are shown below.',
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final remoteIds = _remote.map((v) => v['syncId']).toSet();
    final records = <({String line, String title, String detail, bool synced})>[
      ..._remote.map(
        (v) => (
          line: v['productLine'] as String,
          title: (v['outlet']?['name'] as String?) ?? 'Visit',
          detail:
              '${v['outcome'].toString().replaceAll('_', ' ')} · ${DateFormat('d MMM yyyy').format(DateTime.parse(v['checkInAt']))}${((v['photos'] as List?)?.length ?? 0) > 0 ? ' · ${((v['photos'] as List).length)} photo(s)' : ''}',
          synced: true,
        ),
      ),
      ..._local
          .where((v) => !remoteIds.contains(v.syncId))
          .map(
            (v) => (
              line: v.productLine,
              title: v.outletName ?? 'Visit',
              detail:
                  '${v.outcome.replaceAll('_', ' ')} · ${DateFormat('d MMM yyyy').format(v.checkInAt)}${v.allPhotoPaths.isNotEmpty ? ' · ${v.allPhotoPaths.length} photo(s)' : ''}',
              synced: v.synced,
            ),
          ),
    ].where((v) => _line == 'ALL' || v.line == _line).toList();
    final syncedCount = records.where((r) => r.synced).length;
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.only(bottom: 110),
          children: [
            PageHeader(
              title: 'Reports',
              subtitle: 'Your work, accounted for.',
              gradientColors: const [Color(0xFF2563EB), Color(0xFF1E40AF)],
              actions: [
                IconButton(
                  tooltip: 'Refresh reports',
                  onPressed: _busy ? null : _load,
                  icon: const Icon(Icons.refresh, color: Colors.white),
                ),
              ],
              child: Text(
                '${records.length} visit report(s) \u00b7 $syncedCount synced to CRM',
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(color: Colors.white70),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'Recent 300 server visits and 300 imported Lipa merchant results, plus device records.',
                  ),
                  Wrap(
                    spacing: 8,
                    children: ['ALL', 'FWA', 'SME', 'LIPA', 'GENERAL']
                        .map(
                          (line) => FilterChip(
                            label: Text(line == 'ALL' ? 'All products' : line),
                            selected: _line == line,
                            onSelected: (_) => setState(() => _line = line),
                          ),
                        )
                        .toList(),
                  ),
                  if (_busy) const LinearProgressIndicator(),
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Text(_error!),
                    ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    onPressed: _busy
                        ? null
                        : () async {
                            await ref
                                .read(rtmControllerProvider.notifier)
                                .syncNow();
                            await _load();
                          },
                    icon: const Icon(Icons.sync),
                    label: const Text('Sync pending reports'),
                  ),
                  const SectionTitle('Visit reports'),
                  if (!_busy && records.isEmpty)
                    const EmptyState(
                      icon: Icons.receipt_long_outlined,
                      title: 'No reports for this product',
                    ),
                  ...records.map(
                    (r) => Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: _lineColor(
                            r.line,
                          ).withValues(alpha: 0.15),
                          child: Icon(
                            r.synced ? Icons.check : Icons.schedule,
                            size: 16,
                            color: _lineColor(r.line),
                          ),
                        ),
                        isThreeLine: true,
                        title: Text(r.title),
                        subtitle: Text(
                          '${r.line} · ${r.detail}\n${r.synced ? 'Synced to CRM' : 'Pending upload — saved on device'}',
                        ),
                        trailing: Icon(
                          r.synced
                              ? Icons.cloud_done_outlined
                              : Icons.cloud_upload_outlined,
                          semanticLabel: r.synced ? 'Synced' : 'Pending',
                        ),
                      ),
                    ),
                  ),
                  if (_line == 'ALL' || _line == 'LIPA') ...[
                    const SectionTitle('Weekly Lipa results'),
                    if (!_busy && _merchants.isEmpty)
                      const EmptyState(
                        icon: Icons.event_note_outlined,
                        title: 'No weekly results yet',
                        subtitle:
                            'Your results appear after a manager imports and matches the weekly report.',
                      ),
                    ..._merchants.map(
                      (m) => Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: ListTile(
                          title: Text('Merchant ${m['merchantCode']}'),
                          subtitle: Text(
                            '${m['qualified'] == true ? 'Qualified' : 'Not qualified'}${m['isHvc'] == true ? ' · HVC' : ''}\n${m['batch']['fileName']} · ${m['batch']['status']}',
                          ),
                          isThreeLine: true,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
