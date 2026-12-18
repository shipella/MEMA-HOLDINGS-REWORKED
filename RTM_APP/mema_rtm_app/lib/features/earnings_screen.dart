import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';

import '../core/commission.dart';
import '../main.dart' show finTeal, finMint;
import '../state/app_state.dart';
import 'common.dart';

class EarningsScreen extends ConsumerWidget {
  const EarningsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final now = DateTime.now();
    final month = state.earningsMonth == 0 ? now.month : state.earningsMonth;
    final year = state.earningsYear == 0 ? now.year : state.earningsYear;
    final fwa = state.earningsByLine['FWA'] ?? 0;
    final sme = state.earningsByLine['SME'] ?? 0;
    final lipa = state.earningsByLine['LIPA'] ?? 0;

    void shift(int delta) {
      var m = month + delta;
      var y = year;
      if (m < 1) {
        m = 12;
        y--;
      }
      if (m > 12) {
        m = 1;
        y++;
      }
      ref.read(rtmControllerProvider.notifier).loadEarnings(m, y);
    }

    final scheme = theme.colorScheme;
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () => ref.read(rtmControllerProvider.notifier).refreshAll(),
        child: ListView(
          padding: const EdgeInsets.only(bottom: 110),
          children: [
            PageHeader(
              title: 'My earnings',
              subtitle: DateFormat('MMMM yyyy').format(DateTime(year, month)),
              gradientColors: const [Color(0xFF059669), Color(0xFF065F46)],
              child: Material(
                color: scheme.surface,
                elevation: 1,
                borderRadius: BorderRadius.circular(999),
                child: Row(
                  children: [
                    IconButton(
                      onPressed: () => shift(-1),
                      icon: const Icon(Icons.chevron_left),
                    ),
                    Expanded(
                      child: TextButton.icon(
                        icon: const Icon(
                          Icons.calendar_month_outlined,
                          size: 18,
                        ),
                        label: Text(
                          DateFormat('MMMM yyyy').format(DateTime(year, month)),
                        ),
                        onPressed: state.loading
                            ? null
                            : () => _pickMonth(context, ref, month, year),
                      ),
                    ),
                    IconButton(
                      onPressed: () => shift(1),
                      icon: const Icon(Icons.chevron_right),
                    ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (!state.earningsFromApi)
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Text(
                        'Showing saved earnings \u2014 pull to refresh when online.',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                    ),
                  SectionTitle(
                    DateFormat('MMMM yyyy').format(DateTime(year, month)),
                  ),
                  StaggerItem(
                    index: 1,
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'TOTAL ESTIMATED',
                              style: theme.textTheme.labelSmall?.copyWith(
                                letterSpacing: 1.2,
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              formatTzs(state.monthEarningsTotal),
                              style: theme.textTheme.headlineMedium?.copyWith(
                                fontWeight: FontWeight.w900,
                                color: finTeal,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  StaggerItem(
                    index: 2,
                    child: Card(
                      margin: const EdgeInsets.only(top: 12),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'FWA — commission & transport',
                              style: theme.textTheme.titleSmall?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 8),
                            _moneyRow(context, 'Package commission', fwa),
                            _moneyRow(
                              context,
                              'Accounts made (GA)',
                              null,
                              note: '${state.gaCount} GA',
                            ),
                            _moneyRow(
                              context,
                              'Transport allowance projection',
                              state.transportProjection.toDouble(),
                              note: state.gaCount == 0
                                  ? 'Make FWA sales to earn transport per GA'
                                  : '${formatTzs(transportPerGa(state.gaCount))} × ${state.gaCount} GA',
                            ),
                            const Divider(height: 20),
                            Text(
                              'SME Combo — 30% of package price',
                              style: theme.textTheme.titleSmall?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 8),
                            _moneyRow(context, 'SME commission', sme),
                            if (sme > 0)
                              _moneyRow(
                                context,
                                'Monthly vocha eligibility',
                                null,
                                note: 'Eligible — any sale this month',
                              ),
                            const Divider(height: 20),
                            Text(
                              'Lipa Kwa Simu — weekly tracker',
                              style: theme.textTheme.titleSmall?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Qualified accounts are labelled in the weekly Lipa report fed into the CRM. TSh 15,000 per qualified account.',
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                            const SizedBox(height: 8),
                            _moneyRow(
                              context,
                              'Qualified accounts (month) — ${state.lipaQualified}',
                              lipa,
                            ),
                            if (state.lipaNextBandAt != null)
                              Text(
                                '${state.lipaNextBandAt! - state.lipaQualified} more qualified account(s) to reach the next monthly bonus band.',
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: theme.colorScheme.onSurfaceVariant,
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SectionTitle('Ledger entries'),
                  if (state.loading)
                    const Padding(
                      padding: EdgeInsets.all(24),
                      child: Center(child: CircularProgressIndicator()),
                    )
                  else if (state.earningsEntries.isEmpty)
                    const Card(
                      child: EmptyState(
                        icon: Icons.account_balance_wallet_outlined,
                        title: 'No earnings yet this month',
                        subtitle:
                            'Record FWA or SME sales during visits to see commissions here.',
                      ),
                    )
                  else
                    ...state.earningsEntries.asMap().entries.map(
                      (e) => StaggerItem(
                        index: e.key.clamp(0, 8),
                        child: Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: finMint,
                              child: Icon(
                                e.value.line == 'LIPA'
                                    ? Icons.phone_android_outlined
                                    : Icons.payments_outlined,
                                color: finTeal,
                                size: 18,
                              ),
                            ),
                            title: Text(
                              e.value.note ?? e.value.type,
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            subtitle: Text(
                              '${e.value.line} · ${e.value.type} · ${e.value.status}${e.value.createdAt != null ? ' · ${DateFormat('d MMM').format(e.value.createdAt!)}' : ''}',
                            ),
                            trailing: Text(
                              formatTzs(e.value.amount),
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                              ),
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
    );
  }

  Future<void> _pickMonth(
    BuildContext context,
    WidgetRef ref,
    int month,
    int year,
  ) async {
    var selYear = year;
    final picked = await showModalBottomSheet<({int month, int year})>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final scheme = Theme.of(ctx).colorScheme;
          return Container(
            decoration: BoxDecoration(
              color: scheme.surface,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(28),
              ),
            ),
            padding: EdgeInsets.fromLTRB(
              20,
              10,
              20,
              MediaQuery.of(ctx).padding.bottom + 20,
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
                  children: [
                    IconButton(
                      tooltip: 'Previous year',
                      icon: const Icon(Icons.chevron_left),
                      onPressed: () => setSheetState(() => selYear--),
                    ),
                    Expanded(
                      child: Text(
                        '$selYear',
                        textAlign: TextAlign.center,
                        style: Theme.of(ctx).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    IconButton(
                      tooltip: 'Next year',
                      icon: const Icon(Icons.chevron_right),
                      onPressed: () => setSheetState(() => selYear++),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  alignment: WrapAlignment.center,
                  children: [
                    for (var m = 1; m <= 12; m++)
                      ChoiceChip(
                        label: Text(
                          DateFormat('MMMM').format(DateTime(selYear, m)),
                        ),
                        selected: m == month && selYear == year,
                        onSelected: (_) =>
                            Navigator.of(ctx).pop((month: m, year: selYear)),
                      ),
                  ],
                ),
              ],
            ),
          );
        },
      ),
    );
    if (picked != null) {
      await ref
          .read(rtmControllerProvider.notifier)
          .loadEarnings(picked.month, picked.year);
    }
  }

  Widget _moneyRow(
    BuildContext context,
    String label,
    double? amount, {
    String? note,
  }) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(child: Text(label, style: theme.textTheme.bodyMedium)),
          if (amount != null)
            Text(
              formatTzs(amount),
              style: theme.textTheme.bodyMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            )
          else if (note != null)
            Flexible(
              child: Text(
                note,
                textAlign: TextAlign.end,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
