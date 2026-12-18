import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mema_rtm_app/core/models.dart';
import 'package:mema_rtm_app/core/store.dart';
import 'package:mema_rtm_app/features/common.dart';
import 'package:mema_rtm_app/features/visit_form_screen.dart';
import 'package:mema_rtm_app/features/earnings_screen.dart';
import 'package:mema_rtm_app/features/signup_screen.dart';
import 'package:mema_rtm_app/state/app_state.dart';

class MemoryStore extends LocalStore {
  final values = <String, String>{};
  @override
  Future<String?> getKv(String key) async => values[key];
  @override
  Future<void> setKv(String key, String value) async {
    values[key] = value;
  }

  @override
  Future<void> useAccount(String scope) async {}
}

void main() {
  testWidgets('Lipa cannot self-qualify or enter a sale amount', (
    tester,
  ) async {
    await tester.pumpWidget(
      const ProviderScope(
        child: MaterialApp(
          home: VisitFormScreen(
            outlet: Outlet(id: 1, name: 'Test outlet', type: 'SHOP'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Lipa'));
    await tester.pumpAndSettle();
    expect(find.text('Qualified account'), findsNothing);
    expect(find.text('Sale amount (TSh)'), findsNothing);
    expect(find.text('Onboarding completed'), findsOneWidget);
  });
  testWidgets('earnings month opens a bottom-sheet selector', (tester) async {
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: EarningsScreen())),
    );
    await tester.tap(find.byIcon(Icons.calendar_month_outlined));
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsOneWidget);
    expect(find.text('December'), findsWidgets);
  });
  testWidgets('signup requires complete details and a strong password', (
    tester,
  ) async {
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: SignupScreen())),
    );
    await tester.ensureVisible(find.text('Submit application'));
    await tester.tap(find.text('Submit application'));
    await tester.pumpAndSettle();
    expect(find.text('Use at least 12 characters'), findsOneWidget);
    expect(find.text('Enter a valid email'), findsOneWidget);
    expect(find.text('Enter your phone number'), findsOneWidget);
  });
  testWidgets('floating dock labels the work plan destination', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          home: FloatingDock(currentIndex: 1, onDestinationSelected: (_) {}),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Work Plan'), findsOneWidget);
    expect(find.text('Beat Plan'), findsNothing);
  });
  test('theme and language settings persist through the controller', () async {
    final store = MemoryStore();
    final container = ProviderContainer(
      overrides: [storeProvider.overrideWithValue(store)],
    );
    addTearDown(container.dispose);
    final controller = container.read(rtmControllerProvider.notifier);

    await controller.setThemeMode(ThemeMode.dark);
    await controller.setLocale('sw');

    final state = container.read(rtmControllerProvider);
    expect(state.themeMode, ThemeMode.dark);
    expect(state.localeCode, 'sw');
    expect(state.tr('Work Plan', 'Mpango wa kazi'), 'Mpango wa kazi');
    expect(store.values['theme_mode'], 'dark');
    expect(store.values['locale_code'], 'sw');
  });
}
