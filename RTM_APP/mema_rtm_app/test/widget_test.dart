import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mema_rtm_app/main.dart';
import 'package:mema_rtm_app/core/store.dart';
import 'package:mema_rtm_app/core/models.dart';
import 'package:mema_rtm_app/state/app_state.dart';

class TestStore extends LocalStore {
  final values = <String, String>{};
  final savedOutlets = <Outlet>[];
  final savedVisits = <VisitRecord>[];

  @override
  Future<String?> getKv(String key) async => values[key];
  @override
  Future<void> setKv(String key, String value) async {
    values[key] = value;
  }

  @override
  Future<void> useAccount(String scope) async {}
  @override
  Future<List<Outlet>> outlets() async => savedOutlets;
  @override
  Future<void> saveOutlets(List<Outlet> outlets) async {
    savedOutlets
      ..clear()
      ..addAll(outlets);
  }

  @override
  Future<List<VisitRecord>> visits() async => savedVisits;
  @override
  Future<void> putVisit(VisitRecord visit) async {
    savedVisits.add(visit);
  }
}

void main() {
  testWidgets('onboarding leads to production login with no demo entry', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1080, 1920);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.runAsync(() async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [storeProvider.overrideWithValue(TestStore())],
          child: const MemaRtmApp(),
        ),
      );
      for (var i = 0; i < 12; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 120));
        await tester.pump();
      }
    });

    expect(find.text('A clearer day in the field.'), findsOneWidget);
    await tester.tap(find.text('Skip'));
    await tester.pumpAndSettle();

    expect(find.text('Sign in to workspace'), findsOneWidget);
    expect(find.textContaining('demo'), findsNothing);
    expect(find.textContaining('Demo'), findsNothing);
    expect(find.text('New agent? Apply for an account'), findsOneWidget);
    expect(find.byType(TextFormField), findsNWidgets(2));
  });
}
