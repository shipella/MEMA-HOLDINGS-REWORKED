import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../core/commission.dart';
import '../main.dart' show finTeal, finTealDark, finMint, finGold;
import '../state/app_state.dart';
import 'common.dart';

Widget _earnTag(String label, String amount, Color color) => Chip(
  avatar: Container(
    width: 8,
    height: 8,
    decoration: BoxDecoration(shape: BoxShape.circle, color: color),
  ),
  label: Text('$label $amount'),
  visualDensity: VisualDensity.compact,
  side: BorderSide.none,
  backgroundColor: color.withValues(alpha: 0.12),
  labelStyle: TextStyle(
    fontSize: 11,
    fontWeight: FontWeight.w700,
    color: color,
  ),
);

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  Future<void> _dayAction(
    BuildContext context,
    WidgetRef ref,
    bool dayIn,
  ) async {
    // No selfie needed to start work — agents may add a profile photo later in Profile.
    await ref.read(rtmControllerProvider.notifier).dayInOut(dayIn: dayIn);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final totalOutlets = state.outlets.length;
    final visitedToday = state.visits.length;
    final progress = totalOutlets == 0
        ? 0.0
        : (visitedToday / totalOutlets).clamp(0.0, 1.0);
    final firstName = (state.user?.name ?? 'Agent').split(' ').first;
    final initials = (state.user?.name ?? 'M')
        .split(' ')
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s[0].toUpperCase())
        .join();
    final darkHeader = theme.brightness == Brightness.dark;

    ref.listen<RtmState>(rtmControllerProvider, (prev, next) {
      final msg = next.notice ?? next.error;
      final prevMsg = prev?.notice ?? prev?.error;
      if (msg != null && msg != prevMsg) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(msg)));
      }
    });

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () => ref.read(rtmControllerProvider.notifier).refreshAll(),
        child: ListView(
          padding: const EdgeInsets.only(bottom: 110),
          children: [
            // Curved color header (edge-to-edge). The greeting block is
            // centered between symmetric 42dp side buttons (profile photo
            // left, leaderboard right) so it never sits tilted left.
            // The earnings card is a non-positioned stack child, so the
            // stack height grows with the card — cards can never overlap
            // the content below at any font scale.
            Stack(
              children: [
                Container(
                  height: 196,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: darkHeader
                          ? [finTeal, finTealDark]
                          : [const Color(0xFFCBE8C2), const Color(0xFFE9F3DF)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: const BorderRadius.vertical(
                      bottom: Radius.circular(36),
                    ),
                  ),
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(
                      20,
                      MediaQuery.of(context).padding.top + 12,
                      20,
                      0,
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        GestureDetector(
                          onTap: () => context.go('/profile'),
                          child: Material(
                            elevation: 2,
                            shadowColor: Colors.black.withValues(alpha: 0.15),
                            shape: const CircleBorder(),
                            child: MobileAvatar(
                              photoUrl: state.user?.photoUrl,
                              initials: initials,
                              radius: 21,
                              backgroundColor: finTeal,
                              foregroundColor: finGold,
                            ),
                          ),
                        ),
                        Expanded(
                          child: Column(
                            children: [
                              Image.asset('assets/logo.png', height: 30),
                              const SizedBox(height: 6),
                              Text(
                                'Karibu, $firstName',
                                textAlign: TextAlign.center,
                                style: theme.textTheme.titleLarge?.copyWith(
                                  color: darkHeader
                                      ? Colors.white
                                      : finTealDark,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                DateFormat(
                                  'EEEE, d MMMM',
                                  state.localeCode,
                                ).format(DateTime.now()),
                                textAlign: TextAlign.center,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: darkHeader
                                      ? finMint
                                      : finTealDark.withValues(alpha: 0.75),
                                ),
                              ),
                            ],
                          ),
                        ),
                        Material(
                          color: theme.colorScheme.surface,
                          elevation: 2,
                          shadowColor: Colors.black.withValues(alpha: 0.15),
                          shape: const CircleBorder(),
                          child: IconButton(
                            tooltip: state.tr('Leaderboard', 'Ubora wa timu'),
                            onPressed: () => context.push('/leaderboard'),
                            icon: const Icon(
                              Icons.emoji_events_outlined,
                              color: finTeal,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 150, 16, 0),
                  child: StaggerItem(
                    index: 0,
                    child: Container(
                      decoration: BoxDecoration(
                        color: theme.colorScheme.surface,
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(
                          color: theme.colorScheme.outlineVariant.withValues(
                            alpha: 0.5,
                          ),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.12),
                            blurRadius: 18,
                            offset: const Offset(0, 8),
                          ),
                        ],
                      ),
                      padding: const EdgeInsets.fromLTRB(18, 16, 18, 14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      state.tr(
                                        'Estimated earnings this month',
                                        'Mapato makadirio ya mwezi huu',
                                      ),
                                      style: theme.textTheme.bodySmall
                                          ?.copyWith(
                                            color: theme
                                                .colorScheme
                                                .onSurfaceVariant,
                                          ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      formatTzs(state.monthEarningsTotal),
                                      style: theme.textTheme.headlineMedium
                                          ?.copyWith(
                                            color: finTeal,
                                            fontWeight: FontWeight.w700,
                                          ),
                                    ),
                                    const SizedBox(height: 8),
                                    Wrap(
                                      spacing: 6,
                                      runSpacing: 6,
                                      children: [
                                        _earnTag(
                                          'FWA',
                                          formatTzs(
                                            state.earningsByLine['FWA'] ?? 0,
                                          ),
                                          finTeal,
                                        ),
                                        _earnTag(
                                          'SME',
                                          formatTzs(
                                            state.earningsByLine['SME'] ?? 0,
                                          ),
                                          const Color(0xFF2563EB),
                                        ),
                                        _earnTag(
                                          'Lipa',
                                          formatTzs(
                                            state.earningsByLine['LIPA'] ?? 0,
                                          ),
                                          const Color(0xFF7C3AED),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                              Container(
                                width: 56,
                                height: 56,
                                decoration: BoxDecoration(
                                  color: darkHeader
                                      ? theme.colorScheme.primaryContainer
                                      : const Color(0xFFDFF0D2),
                                  borderRadius: BorderRadius.circular(18),
                                ),
                                child: const Icon(
                                  Icons.account_balance_wallet_outlined,
                                  color: finTeal,
                                  size: 28,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Align(
                            alignment: Alignment.centerLeft,
                            child: FilledButton.icon(
                              onPressed: () => context.go('/earnings'),
                              icon: const Icon(
                                Icons.bar_chart_outlined,
                                size: 18,
                              ),
                              label: Text(
                                state.tr(
                                  'View commission breakdown',
                                  'Ona mgawanyo wa kamisheni',
                                ),
                              ),
                              style: FilledButton.styleFrom(
                                backgroundColor: finGold,
                                foregroundColor: finTealDark,
                                elevation: 2,
                                shadowColor: finTeal.withValues(alpha: 0.35),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (state.pendingSync > 0 || state.visits.isNotEmpty) ...[
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: state.pendingSync > 0
                            ? const Color(0xFFFEF3C7)
                            : const Color(0xFFD1FAE5),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            state.pendingSync > 0
                                ? Icons.cloud_upload_outlined
                                : Icons.cloud_done_outlined,
                            size: 18,
                            color: state.pendingSync > 0
                                ? const Color(0xFF92400E)
                                : const Color(0xFF065F46),
                          ),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              state.pendingSync > 0
                                  ? state.tr(
                                      '${state.pendingSync} visit(s) waiting to sync — sending automatically when online',
                                      'Tembeleo ${state.pendingSync} zinasubiri kusawazishwa — zitatumwa kiotomatiki mtandaoni',
                                    )
                                  : state.tr(
                                      'All visits synced to MEMA CRM',
                                      'Tembeleo zote zimesawazishwa kwenye CRM',
                                    ),
                              style: TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 12.5,
                                color: state.pendingSync > 0
                                    ? const Color(0xFF92400E)
                                    : const Color(0xFF065F46),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                  ],
                  StaggerItem(
                    index: 1,
                    child: Card(
                      margin: const EdgeInsets.only(top: 14),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  state.checkedIn
                                      ? Icons.waving_hand_outlined
                                      : Icons.waving_hand,
                                  color: finTeal,
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    state.checkedIn
                                        ? (state.checkedOut
                                              ? 'Day completed. Hongera!'
                                              : 'You are in the field')
                                        : 'Start your day',
                                    style: theme.textTheme.titleMedium
                                        ?.copyWith(fontWeight: FontWeight.w800),
                                  ),
                                ),
                                if (state.checkInAt != null)
                                  Text(
                                    '${state.checkInAt!.hour.toString().padLeft(2, '0')}:${state.checkInAt!.minute.toString().padLeft(2, '0')}',
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: theme.colorScheme.onSurfaceVariant,
                                    ),
                                  ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              state.checkedIn
                                  ? 'GPS check-in recorded. Visits today sync to MEMA CRM.'
                                  : 'Tap Day In to record your location and start today\u2019s work plan.',
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                Expanded(
                                  child: FilledButton.icon(
                                    onPressed: state.loading || state.checkedIn
                                        ? null
                                        : () => _dayAction(context, ref, true),
                                    icon: const Icon(Icons.login),
                                    label: const Text('Day In'),
                                    style: FilledButton.styleFrom(
                                      backgroundColor: finGold,
                                      foregroundColor: finTealDark,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: OutlinedButton.icon(
                                    onPressed:
                                        state.loading ||
                                            !state.checkedIn ||
                                            state.checkedOut
                                        ? null
                                        : () => _dayAction(context, ref, false),
                                    icon: const Icon(Icons.logout),
                                    label: const Text('Day Out'),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  StaggerItem(
                    index: 2,
                    child: Card(
                      margin: const EdgeInsets.only(top: 14),
                      color: finMint,
                      child: ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: finTeal,
                          child: Icon(
                            Icons.auto_awesome,
                            color: Colors.white,
                            size: 20,
                          ),
                        ),
                        title: const Text(
                          'Today\u2019s AI work plan',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                        subtitle: Text(
                          state.aiPlan.isEmpty
                              ? 'Build a route-ordered plan of nearby businesses likely to need FWA, SME or Lipa.'
                              : '${state.aiPlan.length} stop(s) ready via ${state.aiSource ?? 'AI'} — tap to view the route.',
                        ),
                        trailing: state.aiBusy
                            ? const SizedBox(
                                height: 20,
                                width: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: finTeal,
                                ),
                              )
                            : const Icon(Icons.chevron_right),
                        onTap: state.aiBusy
                            ? null
                            : () => context.go('/work-plan'),
                      ),
                    ),
                  ),
                  if (state.pendingShare != null) ...[
                    const SizedBox(height: 14),
                    StaggerItem(
                      index: 1,
                      child: Card(
                        color: theme.colorScheme.primaryContainer,
                        child: ListTile(
                          leading: const Icon(Icons.share_outlined),
                          title: const Text('Report received from another app'),
                          subtitle: Text(
                            state.pendingShare!.text != null &&
                                    state.pendingShare!.text!.trim().isNotEmpty
                                ? state.pendingShare!.text!.trim().substring(
                                    0,
                                    state.pendingShare!.text!.trim().length > 90
                                        ? 90
                                        : state.pendingShare!.text!
                                              .trim()
                                              .length,
                                  )
                                : '${state.pendingShare!.files.length} photo(s) shared',
                          ),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: () => context.push('/share-import'),
                        ),
                      ),
                    ),
                  ],
                  const SectionTitle('Today\u2019s work plan'),
                  StaggerItem(
                    index: 2,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '$visitedToday of $totalOutlets outlets visited',
                                  style: theme.textTheme.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                Text(
                                  '${(progress * 100).round()}%',
                                  style: theme.textTheme.titleSmall?.copyWith(
                                    color: finTeal,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            CapsuleProgress(
                              value: totalOutlets == 0 ? 0 : progress,
                              color: finGold,
                            ),
                            const SizedBox(height: 14),
                            FilledButton.icon(
                              onPressed: totalOutlets == 0
                                  ? null
                                  : () => context.go('/work-plan'),
                              icon: const Icon(Icons.route_outlined),
                              label: const Text('Open today\u2019s plan'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SectionTitle('Monthly targets'),
                  if (state.targets.isEmpty)
                    const Card(
                      child: EmptyState(
                        icon: Icons.track_changes_outlined,
                        title: 'No targets yet',
                        subtitle:
                            'Your supervisor sets monthly targets in the CRM.',
                      ),
                    )
                  else
                    ...state.targets.asMap().entries.map(
                      (e) => StaggerItem(
                        index: 3 + e.key,
                        child: Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      e.value.category,
                                      style: theme.textTheme.titleSmall
                                          ?.copyWith(
                                            fontWeight: FontWeight.w800,
                                          ),
                                    ),
                                    Text(
                                      '${e.value.achieved.toStringAsFixed(0)} / ${e.value.target.toStringAsFixed(0)}',
                                      style: theme.textTheme.bodySmall
                                          ?.copyWith(
                                            color: theme
                                                .colorScheme
                                                .onSurfaceVariant,
                                          ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                CapsuleProgress(
                                  value: e.value.target <= 0
                                      ? 0
                                      : (e.value.achieved / e.value.target)
                                            .clamp(0.0, 1.0),
                                  color: finTeal,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  if (state.pendingSync > 0) ...[
                    const SizedBox(height: 8),
                    Card(
                      color: theme.colorScheme.secondaryContainer,
                      child: ListTile(
                        leading: const Icon(Icons.cloud_off_outlined),
                        title: Text(
                          '${state.pendingSync} visit(s) waiting to sync',
                        ),
                        subtitle: const Text(
                          'They are saved on this phone and will upload automatically.',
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
