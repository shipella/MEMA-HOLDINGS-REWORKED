import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:permission_handler/permission_handler.dart';

import 'package:image_picker/image_picker.dart';

import '../main.dart' show finTeal, finGold;
import '../core/tracking.dart';
import '../state/app_state.dart';
import 'common.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final user = state.user;
    final initials = (user?.name ?? 'M')
        .split(' ')
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s[0].toUpperCase())
        .join();

    final connLabel = switch (state.serverStatus) {
      'connected' => state.tr(
        'Connected to MEMA CRM',
        'Imeunganishwa na MEMA CRM',
      ),
      'offline' => state.tr(
        'Not reachable — working offline',
        'Haifikiki — unafanya kazi nje ya mtandao',
      ),
      _ => state.tr('Not checked yet', 'Haijachunguzwa bado'),
    };

    return Scaffold(
      body: ListView(
        padding: const EdgeInsets.only(bottom: 110),
        children: [
          PageHeader(
            title: state.tr('Profile', 'Profaili'),
            gradientColors: const [Color(0xFF334155), Color(0xFF1E293B)],
            child: Row(
              children: [
                MobileAvatar(
                  photoUrl: user?.photoUrl,
                  initials: initials,
                  radius: 30,
                  backgroundColor: finTeal,
                  foregroundColor: finGold,
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user?.name ?? 'MEMA Agent',
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        user?.email ?? '',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: Colors.white70,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        children: [
                          Chip(
                            label: Text(
                              user?.role ?? 'Sales Agent',
                              style: const TextStyle(
                                color: Color(0xFF1E293B),
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            visualDensity: VisualDensity.compact,
                            backgroundColor: Colors.white,
                            side: BorderSide.none,
                          ),
                          Chip(
                            label: Text(
                              state.serverStatus == 'connected'
                                  ? state.tr('Connected', 'Imeunganishwa')
                                  : state.serverStatus == 'offline'
                                  ? state.tr('Offline', 'Hakuna mtandao')
                                  : state.tr('Server', 'Seva'),
                              style: const TextStyle(
                                color: Color(0xFF1E293B),
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            visualDensity: VisualDensity.compact,
                            backgroundColor: Colors.white,
                            side: BorderSide.none,
                            avatar: Icon(
                              state.serverStatus == 'offline'
                                  ? Icons.cloud_off_outlined
                                  : Icons.cloud_done_outlined,
                              size: 14,
                              color: const Color(0xFF1E293B),
                            ),
                          ),
                        ],
                      ),
                    ],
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
                const SectionTitle('Profile photo'),
                StaggerItem(
                  index: 1,
                  child: Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.photo_camera_outlined,
                        color: finTeal,
                      ),
                      title: const Text('Choose profile photo'),
                      subtitle: const Text('Select a photo from your device.'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () async {
                        try {
                          final picked = await ImagePicker().pickImage(
                            source: ImageSource.gallery,
                            maxWidth: 800,
                            imageQuality: 70,
                          );
                          if (picked != null && context.mounted) {
                            final ok = await ref
                                .read(rtmControllerProvider.notifier)
                                .uploadSelfie(picked.path);
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    ok
                                        ? 'Profile photo updated.'
                                        : 'Could not upload photo. You are still signed in.',
                                  ),
                                ),
                              );
                            }
                          }
                        } catch (_) {
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text(
                                  'Could not open photos. Please try again.',
                                ),
                              ),
                            );
                          }
                        }
                      },
                    ),
                  ),
                ),
                const SectionTitle('Sync'),
                Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: ListTile(
                    leading: const Icon(Icons.emoji_events_outlined),
                    title: const Text('Leaderboard'),
                    subtitle: const Text('Monthly target progress and stars'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push('/leaderboard'),
                  ),
                ),
                StaggerItem(
                  index: 1,
                  child: Card(
                    child: Column(
                      children: [
                        ListTile(
                          leading: const Icon(Icons.cloud_upload_outlined),
                          title: Text(
                            state.pendingSync == 0
                                ? 'All visits synced'
                                : '${state.pendingSync} visit(s) waiting to sync',
                          ),
                          subtitle: const Text(
                            'Visits are saved on this phone first and upload when you are back online.',
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                          child: Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: state.loading
                                      ? null
                                      : () => ref
                                            .read(
                                              rtmControllerProvider.notifier,
                                            )
                                            .syncNow(),
                                  icon: const Icon(Icons.sync),
                                  label: const Text('Sync now'),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: state.loading
                                      ? null
                                      : () => ref
                                            .read(
                                              rtmControllerProvider.notifier,
                                            )
                                            .refreshAll(),
                                  icon: const Icon(Icons.refresh),
                                  label: const Text('Refresh data'),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SectionTitle('Share'),
                StaggerItem(
                  index: 2,
                  child: Card(
                    child: Column(
                      children: [
                        ListTile(
                          leading: const Icon(Icons.share_outlined),
                          title: const Text('Share my day summary'),
                          subtitle: const Text(
                            'Sends today\u2019s visits and sales via WhatsApp or any app you choose.',
                          ),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: () async {
                            final sales = state.visits
                                .where((v) => v.isSale)
                                .length;
                            final summary =
                                'MEMA RTM day summary — ${state.user?.name ?? 'Agent'}\n'
                                'Visits today: ${state.visits.length}\n'
                                'Sales today: $sales\n'
                                'Route tracking: ${state.trackingActive ? 'on' : 'off'}';
                            await NativeBridge().shareText(summary);
                          },
                        ),
                        const ListTile(
                          leading: Icon(Icons.download_outlined),
                          title: Text('Reports shared to MEMA RTM'),
                          subtitle: Text(
                            'Use Share in another app (e.g. Vodacom onboarding) and choose MEMA RTM — it lands on your Home screen to save to an outlet.',
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                SectionTitle(state.tr('Settings', 'Mipangwa')),
                StaggerItem(
                  index: 2,
                  child: Card(
                    child: Column(
                      children: [
                        ListTile(
                          leading: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: const Color(
                                0xFF7C3AED,
                              ).withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(
                              Icons.palette_outlined,
                              color: Color(0xFF7C3AED),
                            ),
                          ),
                          title: Text(state.tr('Theme', 'Mandhari')),
                          subtitle: Text(
                            state.tr('App appearance', 'Mwonekano wa programu'),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                          child: SizedBox(
                            width: double.infinity,
                            child: SegmentedButton<ThemeMode>(
                              segments: [
                                ButtonSegment(
                                  value: ThemeMode.light,
                                  icon: const Icon(Icons.light_mode_outlined),
                                  label: Text(state.tr('Light', 'Mwanga')),
                                ),
                                ButtonSegment(
                                  value: ThemeMode.dark,
                                  icon: const Icon(Icons.dark_mode_outlined),
                                  label: Text(state.tr('Dark', 'Giza')),
                                ),
                                ButtonSegment(
                                  value: ThemeMode.system,
                                  icon: const Icon(
                                    Icons.brightness_auto_outlined,
                                  ),
                                  label: Text(state.tr('System', 'Mfumo')),
                                ),
                              ],
                              selected: {state.themeMode},
                              onSelectionChanged: (s) => ref
                                  .read(rtmControllerProvider.notifier)
                                  .setThemeMode(s.first),
                            ),
                          ),
                        ),
                        ListTile(
                          leading: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: const Color(
                                0xFF059669,
                              ).withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(
                              Icons.language_outlined,
                              color: Color(0xFF059669),
                            ),
                          ),
                          title: Text(state.tr('Language', 'Lugha')),
                          subtitle: Text(
                            state.localeCode == 'sw' ? 'Kiswahili' : 'English',
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                          child: SizedBox(
                            width: double.infinity,
                            child: SegmentedButton<String>(
                              segments: const [
                                ButtonSegment(
                                  value: 'en',
                                  label: Text('English'),
                                ),
                                ButtonSegment(
                                  value: 'sw',
                                  label: Text('Kiswahili'),
                                ),
                              ],
                              selected: {state.localeCode},
                              onSelectionChanged: (s) => ref
                                  .read(rtmControllerProvider.notifier)
                                  .setLocale(s.first),
                            ),
                          ),
                        ),
                        const Divider(height: 1),
                        ListTile(
                          leading: Icon(
                            state.serverStatus == 'connected'
                                ? Icons.cloud_done_outlined
                                : state.serverStatus == 'offline'
                                ? Icons.cloud_off_outlined
                                : Icons.cloud_outlined,
                            color: finTeal,
                          ),
                          title: Text(
                            state.tr(
                              'Server connection',
                              'Muunganisho wa seva',
                            ),
                          ),
                          subtitle: Text(
                            state.serverCheckedAt == null
                                ? connLabel
                                : '$connLabel · ${state.serverCheckedAt!.hour.toString().padLeft(2, '0')}:${state.serverCheckedAt!.minute.toString().padLeft(2, '0')}',
                          ),
                          trailing: IconButton(
                            tooltip: state.tr(
                              'Check connection',
                              'Angalia muunganisho',
                            ),
                            icon: const Icon(Icons.refresh),
                            onPressed: state.loading
                                ? null
                                : () => ref
                                      .read(rtmControllerProvider.notifier)
                                      .checkConnection(),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SectionTitle('About'),
                Card(
                  child: Column(
                    children: [
                      const ListTile(
                        leading: Icon(Icons.info_outline),
                        title: Text('MEMA RTM'),
                        subtitle: Text(
                          'Route-to-market field app · FWA · SME Combo · Lipa Kwa Simu',
                        ),
                      ),
                      ListTile(
                        leading: const Icon(Icons.link_outlined),
                        title: const Text('Server'),
                        subtitle: const Text('MEMA CRM · mema.co.tz'),
                      ),
                      const ListTile(
                        leading: Icon(Icons.lock_outline),
                        title: Text('Privacy'),
                        subtitle: Text(
                          'Location is recorded for check-ins and visits for route compliance, with your knowledge as an agent.',
                        ),
                      ),
                      ListTile(
                        leading: const Icon(Icons.my_location_outlined),
                        title: const Text('Background location permission'),
                        subtitle: const Text(
                          'Set location to "Allow all the time" so the route keeps recording while you use other apps (e.g. Vodacom onboarding).',
                        ),
                        trailing: const Icon(Icons.open_in_new),
                        onTap: () async {
                          await openAppSettings();
                        },
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                OutlinedButton.icon(
                  onPressed: state.loading
                      ? null
                      : () async {
                          final confirm =
                              await showDesignBottomSheet<bool>(
                                context,
                                title: state.tr('Sign out?', 'Toka?'),
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    Text(
                                      state.tr(
                                        'Unsynced visits stay saved on this phone only until you sign in again and sync.',
                                        'Ziara ambazo hazijasawazishwa zitabaki kwenye simu yako hii hadi uingie tena na usawazishe.',
                                      ),
                                    ),
                                    const SizedBox(height: 16),
                                    Row(
                                      children: [
                                        Expanded(
                                          child: OutlinedButton(
                                            onPressed: () => Navigator.of(
                                              context,
                                            ).pop(false),
                                            child: Text(
                                              state.tr('Cancel', 'Ghairi'),
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: FilledButton(
                                            onPressed: () =>
                                                Navigator.of(context).pop(true),
                                            style: FilledButton.styleFrom(
                                              backgroundColor:
                                                  theme.colorScheme.error,
                                              foregroundColor:
                                                  theme.colorScheme.onError,
                                            ),
                                            child: Text(
                                              state.tr('Sign out', 'Toka'),
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ) ??
                              false;
                          if (confirm == true && context.mounted) {
                            await ref
                                .read(rtmControllerProvider.notifier)
                                .logout();
                            if (context.mounted) context.go('/login');
                          }
                        },
                  icon: const Icon(Icons.logout),
                  label: const Text('Sign out'),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(50),
                    foregroundColor: theme.colorScheme.error,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
