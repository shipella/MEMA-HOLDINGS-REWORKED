import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/date_symbol_data_local.dart';

import 'core/models.dart';
import 'core/tracking.dart';
import 'features/onboarding_screen.dart';
import 'features/common.dart' show FloatingDock;
import 'features/work_plan_screen.dart';
import 'features/earnings_screen.dart';
import 'features/reports_screen.dart';
import 'features/leaderboard_screen.dart';
import 'features/home_screen.dart';
import 'features/profile_screen.dart';
import 'features/share_import_screen.dart';
import 'features/visit_form_screen.dart';
import 'state/app_state.dart';

/// Brand accents on a white-first Material surface.
const finTeal = Color(0xFF1B4A42);
const finTealDark = Color(0xFF12332C);
const finMint = Color(0xFFE3F0E9);
const finMintSurface = Color(0xFFEFF6F1);
const finGold = Color(0xFFE8B33C);
const finGoldSoft = Color(0xFFF6E3B4);

/// Brand red used for the boot splash screen.
const splashRed = Color(0xFFE60000);

const vodacomRed = splashRed;

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      systemNavigationBarColor: Colors.transparent,
    ),
  );
  runApp(const ProviderScope(child: MemaRtmApp()));
}

class MemaRtmApp extends ConsumerStatefulWidget {
  const MemaRtmApp({super.key});

  @override
  ConsumerState<MemaRtmApp> createState() => _MemaRtmAppState();
}

class _MemaRtmAppState extends ConsumerState<MemaRtmApp> {
  late final GoRouter _router;
  final ValueNotifier<int> _refresh = ValueNotifier<int>(0);

  @override
  void initState() {
    super.initState();
    _router = GoRouter(
      initialLocation: '/',
      refreshListenable: _refresh,
      redirect: (context, state) {
        final status = ref.read(rtmControllerProvider).authStatus;
        final signedIn = status == AuthStatus.authenticated;
        final onLogin = state.matchedLocation == '/login';
        if (status == AuthStatus.booting) return null;
        if (!signedIn && !onLogin) return '/login';
        if (signedIn && onLogin) return '/';
        return null;
      },
      routes: [
        GoRoute(
          path: '/login',
          builder: (context, state) => const WelcomeGate(),
        ),
        StatefulShellRoute.indexedStack(
          builder: (context, state, navigationShell) {
            return Scaffold(
              extendBody: true,
              body: navigationShell,
              bottomNavigationBar: FloatingDock(
                currentIndex: navigationShell.currentIndex,
                onDestinationSelected: (index) {
                  navigationShell.goBranch(
                    index,
                    initialLocation: index == navigationShell.currentIndex,
                  );
                },
              ),
            );
          },
          branches: [
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/',
                  builder: (context, state) => const HomeScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/work-plan',
                  builder: (context, state) => const WorkPlanScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/reports',
                  builder: (context, state) => const ReportsScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/earnings',
                  builder: (context, state) => const EarningsScreen(),
                ),
              ],
            ),
            StatefulShellBranch(
              routes: [
                GoRoute(
                  path: '/profile',
                  builder: (context, state) => const ProfileScreen(),
                ),
              ],
            ),
          ],
        ),
        GoRoute(
          path: '/leaderboard',
          builder: (context, state) => const LeaderboardScreen(),
        ),
        GoRoute(
          path: '/map/:id',
          builder: (context, state) {
            final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
            return OutletMapScreen(outletId: id);
          },
        ),
        GoRoute(
          path: '/outlet/:id',
          builder: (context, state) {
            final id = int.tryParse(state.pathParameters['id'] ?? '') ?? 0;
            return OutletDetailScreen(outletId: id);
          },
        ),
        GoRoute(
          path: '/share-import',
          builder: (context, state) => const ShareImportScreen(),
        ),
        GoRoute(
          path: '/visit',
          builder: (context, state) {
            final outlet = state.extra as Outlet?;
            if (outlet == null) {
              return Scaffold(
                appBar: AppBar(),
                body: const Center(
                  child: Text(
                    'Outlet not found. Go back and select an outlet.',
                  ),
                ),
              );
            }
            return VisitFormScreen(outlet: outlet);
          },
        ),
      ],
    );
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      ref.listenManual(rtmControllerProvider, (prev, next) {
        if (prev?.authStatus != next.authStatus) {
          _refresh.value++;
        }
      });
      NativeBridge().setShareHandler((share) {
        ref.read(rtmControllerProvider.notifier).setPendingShare(share);
      });
      await ref.read(rtmControllerProvider.notifier).boot();
      await ref.read(rtmControllerProvider.notifier).checkInitialShare();
    });
  }

  @override
  void dispose() {
    _refresh.dispose();
    _router.dispose();
    super.dispose();
  }

  ThemeData _theme(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    final scheme =
        ColorScheme.fromSeed(
          seedColor: finTeal,
          brightness: brightness,
        ).copyWith(
          primary: finTeal,
          onPrimary: Colors.white,
          secondary: finGold,
          onSecondary: finTealDark,
          tertiary: finGold,
          surface: dark ? const Color(0xFF10201C) : Colors.white,
          surfaceContainerHighest: dark
              ? const Color(0xFF1C2F29)
              : finMintSurface,
          primaryContainer: dark ? finTeal : finMint,
          onPrimaryContainer: dark ? finMint : finTealDark,
          secondaryContainer: finGoldSoft,
          onSecondaryContainer: finTealDark,
        );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: dark
          ? const Color(0xFF0B1713)
          : const Color(0xFFF4F7FA),
      cardTheme: CardThemeData(
        elevation: 1,
        shadowColor: finTeal.withValues(alpha: 0.10),
        color: scheme.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          ),
        ),
        margin: EdgeInsets.zero,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: finTeal,
          foregroundColor: Colors.white,
          elevation: 2,
          shadowColor: finTeal.withValues(alpha: 0.35),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(999),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: finTeal,
          elevation: 1,
          shadowColor: finTeal.withValues(alpha: 0.25),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(999),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(18)),
        filled: true,
        fillColor: scheme.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
      ),
      chipTheme: ChipThemeData(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surface,
        elevation: 0,
        indicatorColor: finMint,
        indicatorShape: const StadiumBorder(),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? finTeal : scheme.onSurfaceVariant,
            size: 24,
          );
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            color: selected ? finTeal : scheme.onSurfaceVariant,
            fontWeight: selected ? FontWeight.w800 : FontWeight.w500,
            fontSize: 12,
          );
        }),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(color: finGold),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: finTealDark,
        contentTextStyle: const TextStyle(color: Colors.white),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(rtmControllerProvider);
    if (state.authStatus == AuthStatus.booting) {
      return MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: _theme(Brightness.light),
        locale: Locale(state.localeCode),
        supportedLocales: const [Locale('en'), Locale('sw')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        builder: (context, child) => AnnotatedRegion<SystemUiOverlayStyle>(
          value: const SystemUiOverlayStyle(
            statusBarColor: Colors.transparent,
            systemNavigationBarColor: Colors.transparent,
            statusBarIconBrightness: Brightness.dark,
            systemNavigationBarIconBrightness: Brightness.dark,
          ),
          child: child ?? const SizedBox.shrink(),
        ),
        home: Scaffold(
          backgroundColor: const Color(0xFFF4F7FA),
          body: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(28),
                  child: Image.asset(
                    'assets/icon_new.png',
                    width: 112,
                    height: 112,
                    semanticLabel: 'MEMA RTM',
                  ),
                ),
                const SizedBox(height: 22),
                const Text(
                  'MEMA RTM',
                  style: TextStyle(
                    color: finTealDark,
                    fontSize: 30,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.4,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  state.tr('Route to Market', 'Njia ya Soko'),
                  style: TextStyle(
                    color: finTealDark.withValues(alpha: 0.65),
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 28),
                const CircularProgressIndicator(color: finTeal),
              ],
            ),
          ),
        ),
      );
    }
    return MaterialApp.router(
      title: 'MEMA RTM',
      debugShowCheckedModeBanner: false,
      theme: _theme(Brightness.light),
      darkTheme: _theme(Brightness.dark),
      themeMode: state.themeMode,
      locale: Locale(state.localeCode),
      supportedLocales: const [Locale('en'), Locale('sw')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      builder: (context, child) {
        final isDark =
            state.themeMode == ThemeMode.dark ||
            (state.themeMode == ThemeMode.system &&
                MediaQuery.platformBrightnessOf(context) == Brightness.dark);
        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle(
            statusBarColor: Colors.transparent,
            systemNavigationBarColor: Colors.transparent,
            statusBarIconBrightness: isDark
                ? Brightness.light
                : Brightness.dark,
            systemNavigationBarIconBrightness: isDark
                ? Brightness.light
                : Brightness.dark,
          ),
          child: child ?? const SizedBox.shrink(),
        );
      },
      routerConfig: _router,
    );
  }
}
