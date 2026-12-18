import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../state/app_state.dart';
import 'common.dart';

class LeaderboardScreen extends ConsumerStatefulWidget {
  const LeaderboardScreen({super.key});
  @override
  ConsumerState<LeaderboardScreen> createState() => _LeaderboardScreenState();
}

class _LeaderboardScreenState extends ConsumerState<LeaderboardScreen> {
  List<Map<String, dynamic>> _entries = [];
  bool _busy = true;
  String? _error;
  @override
  void initState() {
    super.initState();
    Future.microtask(_load);
  }

  Future<void> _load() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      {
        final response = await ref
            .read(rtmControllerProvider.notifier)
            .api
            .dio
            .get('/api/mobile/leaderboard');
        if (mounted) {
          setState(
            () => _entries = (response.data['entries'] as List)
                .cast<Map<String, dynamic>>(),
          );
        }
      }
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'Could not load team standings. Try again.');
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.only(bottom: 110),
          children: [
            const PageHeader(
              title: 'Leaderboard',
              subtitle: 'Make every target count.',
              gradientColors: [Color(0xFF4F46E5), Color(0xFF3730A3)],
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    'This month \u00b7 CRM-recorded target attainment',
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Earn one star for every completed 20% of your average target progress. Each category is capped at 100%. Equal progress shares a rank.',
                  ),
                  if (_busy) const LinearProgressIndicator(),
                  if (_error != null) ...[
                    Text(_error!),
                    TextButton(onPressed: _load, child: const Text('Retry')),
                  ],
                  if (!_busy && _error == null && _entries.isEmpty)
                    const EmptyState(
                      icon: Icons.emoji_events_outlined,
                      title: 'No standings yet',
                      subtitle:
                          'Agents appear when monthly CRM targets are assigned.',
                    ),
                  ..._entries.map(
                    (e) => Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      color: e['isYou'] == true
                          ? Theme.of(context).colorScheme.primaryContainer
                          : null,
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 22,
                              backgroundColor: (e['rank'] as int) == 1
                                  ? const Color(0xFFE8B33C)
                                  : (e['rank'] as int) == 2
                                  ? const Color(0xFFC7CEDA)
                                  : (e['rank'] as int) == 3
                                  ? const Color(0xFFCD8F52)
                                  : Theme.of(
                                      context,
                                    ).colorScheme.surfaceContainerHighest,
                              child: Text(
                                '#${e['rank']}',
                                style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: (e['rank'] as int) <= 3
                                      ? const Color(0xFF1E293B)
                                      : Theme.of(context).colorScheme.primary,
                                ),
                              ),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${e['name']}${e['isYou'] == true ? ' · You' : ''}',
                                    style: Theme.of(
                                      context,
                                    ).textTheme.titleMedium,
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    '${e['percent']}% · ${e['hits']}/${e['total']} targets hit',
                                  ),
                                  Semantics(
                                    label: '${e['stars']} out of 5 stars',
                                    child: ExcludeSemantics(
                                      child: Row(
                                        children: List.generate(
                                          5,
                                          (i) => Icon(
                                            i < (e['stars'] as int)
                                                ? Icons.star_rounded
                                                : Icons.star_outline_rounded,
                                            size: 22,
                                            color: Theme.of(
                                              context,
                                            ).colorScheme.primary,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
