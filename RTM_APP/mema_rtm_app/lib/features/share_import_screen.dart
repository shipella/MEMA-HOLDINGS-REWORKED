import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';

import '../core/models.dart';
import '../state/app_state.dart';
import 'common.dart';

/// Receives reports/photos shared from other apps (e.g. the Vodacom
/// onboarding app or WhatsApp) and saves them as an outlet visit note.
class ShareImportScreen extends ConsumerStatefulWidget {
  const ShareImportScreen({super.key});

  @override
  ConsumerState<ShareImportScreen> createState() => _ShareImportScreenState();
}

class _ShareImportScreenState extends ConsumerState<ShareImportScreen> {
  Outlet? _outlet;
  bool _saving = false;

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(rtmControllerProvider);
    final share = state.pendingShare;
    final theme = Theme.of(context);

    if (share == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Shared report')),
        body: const EmptyState(
          icon: Icons.share_outlined,
          title: 'Nothing waiting',
          subtitle:
              'Reports shared to MEMA RTM from other apps will appear here.',
        ),
      );
    }

    final text = (share.text ?? '').trim();
    return Scaffold(
      appBar: AppBar(title: const Text('Save shared report')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Received from another app',
                    style: theme.textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 10),
                  if (text.isNotEmpty)
                    SelectableText(text, style: theme.textTheme.bodyMedium)
                  else
                    Text(
                      '${share.files.length} photo(s) shared',
                      style: theme.textTheme.bodyMedium,
                    ),
                  if (share.files.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      '${share.files.length} photo(s) attached — the first photo is saved with the visit on this phone.',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          const SectionTitle('Save to which outlet?'),
          DropdownButtonFormField<Outlet>(
            key: ValueKey('share-outlet-${state.outlets.length}'),
            initialValue: _outlet,
            decoration: const InputDecoration(
              labelText: 'Outlet',
              border: OutlineInputBorder(),
            ),
            items: state.outlets
                .map(
                  (o) => DropdownMenuItem(
                    value: o,
                    child: Text('${o.name} · ${o.locationLabel}'),
                  ),
                )
                .toList(),
            onChanged: (o) => setState(() => _outlet = o),
          ),
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _saving || _outlet == null
                ? null
                : () async {
                    setState(() => _saving = true);
                    final outlet = _outlet!;
                    final now = DateTime.now();
                    final visit = VisitRecord(
                      syncId: const Uuid().v4(),
                      outletId: outlet.id,
                      outletName: outlet.name,
                      checkInAt: now,
                      checkOutAt: now,
                      outcome: 'SHARED_REPORT',
                      productLine: 'GENERAL',
                      notes: text.isEmpty
                          ? 'Report/photo shared from another app.'
                          : text.substring(
                              0,
                              text.length > 3000 ? 3000 : text.length,
                            ),
                      photoPath: share.files.isEmpty ? null : share.files.first,
                    );
                    await ref
                        .read(rtmControllerProvider.notifier)
                        .submitVisit(visit);
                    ref
                        .read(rtmControllerProvider.notifier)
                        .clearPendingShare();
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Shared report saved to outlet visit.'),
                        ),
                      );
                      context.pop();
                    }
                  },
            style: FilledButton.styleFrom(
              minimumSize: const Size.fromHeight(52),
            ),
            child: _saving
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(
                      color: Colors.white,
                      strokeWidth: 2,
                    ),
                  )
                : const Text('Save to outlet visit'),
          ),
          const SizedBox(height: 10),
          TextButton(
            onPressed: _saving
                ? null
                : () {
                    ref
                        .read(rtmControllerProvider.notifier)
                        .clearPendingShare();
                    context.pop();
                  },
            child: const Text('Discard shared content'),
          ),
        ],
      ),
    );
  }
}
