import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fintrack_flutter/theme/finstack_theme.dart';
import 'package:fintrack_flutter/widgets/brutal.dart';

void main() {
  // Hermetic smoke test — the app's AuthPage requires a live backend, so
  // exercising the theme + brutal widget kit directly keeps CI green while
  // still catching theme-construction and widget-layout regressions.
  testWidgets('FinStack theme renders BrutalCard with content', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: finStackTheme(),
        home: const Scaffold(body: BrutalCard(child: Text('FINSTACK'))),
      ),
    );
    expect(find.text('FINSTACK'), findsOneWidget);
  });

  testWidgets('an existing card switches to the night palette', (tester) async {
    addTearDown(() => FinStackColors.setDark(false));
    const home = Scaffold(body: BrutalCard(child: Text('Ledger')));
    Future<void> setMode(bool dark) async {
      FinStackColors.setDark(dark);
      await tester.pumpWidget(
        MaterialApp(
          theme: finStackTheme(),
          darkTheme: finStackTheme(dark: true),
          themeMode: dark ? ThemeMode.dark : ThemeMode.light,
          home: home,
        ),
      );
      await tester.pumpAndSettle();
    }

    BoxDecoration card() =>
        tester
                .widget<Container>(
                  find
                      .descendant(
                        of: find.byType(BrutalCard),
                        matching: find.byType(Container),
                      )
                      .first,
                )
                .decoration!
            as BoxDecoration;

    await setMode(false);
    expect(card().color, lightPalette.surface);
    await setMode(true);
    expect(card().color, darkPalette.surface);
    expect(FinStackColors.inkOn(darkPalette.onSurface), lightPalette.onSurface);
    expect(
      FinStackColors.inkOn(FinStackColors.brandYellow),
      lightPalette.onSurface,
    );
    expect(FinStackColors.inkOn(darkPalette.surface), darkPalette.onSurface);
  });

  testWidgets('BrutalButton tappable', (tester) async {
    var pressed = false;
    await tester.pumpWidget(
      MaterialApp(
        theme: finStackTheme(),
        home: Scaffold(
          body: BrutalButton(label: 'Retry', onPressed: () => pressed = true),
        ),
      ),
    );
    await tester.tap(find.text('RETRY'));
    expect(pressed, isTrue);
  });
}
