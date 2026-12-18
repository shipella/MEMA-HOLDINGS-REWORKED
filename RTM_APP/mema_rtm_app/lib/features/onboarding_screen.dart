import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../main.dart' show finGold, finTeal;
import '../state/app_state.dart';
import 'auth_screens.dart';
import 'signup_screen.dart';

class WelcomeGate extends ConsumerStatefulWidget {
  const WelcomeGate({super.key});
  @override
  ConsumerState<WelcomeGate> createState() => _WelcomeGateState();
}

class _WelcomeGateState extends ConsumerState<WelcomeGate> {
  bool? _completed;
  int _page = 0;
  final _pages = PageController();

  @override
  void initState() {
    super.initState();
    ref.read(rtmControllerProvider.notifier).store.getKv('onboarding_v3').then((
      value,
    ) {
      if (mounted) setState(() => _completed = value == '1');
    });
  }

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    await ref
        .read(rtmControllerProvider.notifier)
        .store
        .setKv('onboarding_v3', '1');
    if (mounted) setState(() => _completed = true);
  }

  Future<void> _finishAndSignUp() async {
    await _finish();
    if (mounted) {
      await Navigator.of(
        context,
      ).push(MaterialPageRoute<void>(builder: (_) => const SignupScreen()));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_completed == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_completed!) return const LoginScreen();

    final state = ref.watch(rtmControllerProvider);
    final theme = Theme.of(context);
    final steps = [
      (
        Icons.route_outlined,
        state.tr('A clearer day in the field.', 'Siku wazi kazini.'),
        state.tr(
          'Find your assigned outlets, see your AI work plan, and follow the route to your next customer.',
          'Tafuta maduka uliyopewa, angalia mpango wako wa kazi, na ufuate njia hadi kwa mteja wako.',
        ),
      ),
      (
        Icons.cloud_done_outlined,
        state.tr('Your work stays with you.', 'Kazi yako inabaki nawe.'),
        state.tr(
          'Save visits and photos offline. Check Reports to see exactly what has reached the CRM server.',
          'Hifadhi ziara na picha bila mtandao. Angalia Ripoti kuona kilichofika kwenye seva ya CRM.',
        ),
      ),
      (
        Icons.emoji_events_outlined,
        state.tr('See your progress.', 'Ona maendeleo yako.'),
        state.tr(
          'Track monthly earnings, target stars and your place on the team leaderboard.',
          'Fuatilia mapato ya mwezi, nyota za malengo na nafasi yako kwenye ubao wa timu.',
        ),
      ),
    ];
    final isLast = _page == steps.length - 1;
    final reduceMotion = MediaQuery.of(context).disableAnimations;

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
              child: Center(
                child: Image.asset(
                  'assets/logo.png',
                  height: 42,
                  semanticLabel: 'MEMA Holdings',
                ),
              ),
            ),
            Expanded(
              child: PageView.builder(
                controller: _pages,
                itemCount: steps.length,
                onPageChanged: (page) => setState(() => _page = page),
                itemBuilder: (context, i) => SingleChildScrollView(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(28, 16, 28, 24),
                    child: Column(
                      children: [
                        _OnboardingArt(step: i, icon: steps[i].$1),
                        const SizedBox(height: 28),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            for (var d = 0; d < steps.length; d++) ...[
                              if (d > 0) const SizedBox(width: 6),
                              AnimatedContainer(
                                duration: reduceMotion
                                    ? Duration.zero
                                    : const Duration(milliseconds: 220),
                                curve: Curves.easeOutCubic,
                                width: d == i ? 26 : 8,
                                height: 4,
                                decoration: BoxDecoration(
                                  color: d == i
                                      ? finTeal
                                      : theme.colorScheme.outlineVariant,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 20),
                        Text(
                          steps[i].$2,
                          textAlign: TextAlign.center,
                          style: theme.textTheme.headlineMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          steps[i].$3,
                          textAlign: TextAlign.center,
                          style: theme.textTheme.bodyMedium?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                            height: 1.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
              child: Column(
                children: [
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        minimumSize: const Size.fromHeight(54),
                      ),
                      onPressed: () {
                        if (isLast) {
                          _finish();
                        } else {
                          _pages.nextPage(
                            duration: reduceMotion
                                ? Duration.zero
                                : const Duration(milliseconds: 280),
                            curve: Curves.easeOutCubic,
                          );
                        }
                      },
                      child: Text(
                        isLast
                            ? state.tr('Sign in', 'Ingia')
                            : state.tr('Next', 'Endelea'),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(50),
                      ),
                      onPressed: isLast ? _finishAndSignUp : _finish,
                      child: Text(
                        isLast
                            ? state.tr('Sign up', 'Jisajili')
                            : state.tr('Skip', 'Ruka'),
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

/// Code-drawn onboarding illustration in brand colors: soft circles, a big
/// rounded tile with the step icon, and small floating feature cards —
/// echoing the flat illustration style of the reference screenshots.
class _OnboardingArt extends StatelessWidget {
  final int step;
  final IconData icon;
  const _OnboardingArt({required this.step, required this.icon});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final sideIcons = switch (step) {
      0 => (Icons.storefront_outlined, Icons.location_on_outlined),
      1 => (Icons.photo_library_outlined, Icons.receipt_long_outlined),
      _ => (Icons.star_rounded, Icons.track_changes_outlined),
    };
    return SizedBox(
      height: 280,
      width: double.infinity,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Positioned(
            left: 18,
            top: 24,
            child: Container(
              width: 110,
              height: 110,
              decoration: BoxDecoration(
                color: scheme.primaryContainer.withValues(alpha: 0.55),
                shape: BoxShape.circle,
              ),
            ),
          ),
          Positioned(
            right: 24,
            bottom: 18,
            child: Container(
              width: 84,
              height: 84,
              decoration: BoxDecoration(
                color: finGold.withValues(alpha: 0.18),
                shape: BoxShape.circle,
              ),
            ),
          ),
          Container(
            width: 148,
            height: 148,
            decoration: BoxDecoration(
              color: scheme.primary,
              borderRadius: BorderRadius.circular(40),
              boxShadow: [
                BoxShadow(
                  color: scheme.primary.withValues(alpha: 0.28),
                  blurRadius: 24,
                  offset: const Offset(0, 12),
                ),
              ],
            ),
            child: Icon(icon, size: 72, color: scheme.onPrimary),
          ),
          Positioned(
            left: 8,
            bottom: 52,
            child: _artCard(context, sideIcons.$1),
          ),
          Positioned(right: 8, top: 44, child: _artCard(context, sideIcons.$2)),
          if (step == 2)
            Positioned(
              right: 30,
              bottom: 34,
              child: _artCard(context, Icons.payments_outlined),
            ),
        ],
      ),
    );
  }

  Widget _artCard(BuildContext context, IconData icon) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: 58,
      height: 58,
      decoration: BoxDecoration(
        color: scheme.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: scheme.outlineVariant.withValues(alpha: 0.7)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Icon(icon, size: 28, color: scheme.primary),
    );
  }
}
