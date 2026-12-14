import 'package:dio/dio.dart';
import 'package:fintrack_flutter/core/api_client.dart';
import 'package:fintrack_flutter/core/bank_import.dart';
import 'package:fintrack_flutter/features/import_page.dart';
import 'package:fintrack_flutter/features/income_page.dart';
import 'package:fintrack_flutter/features/investments_page.dart';
import 'package:fintrack_flutter/theme/finstack_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<void> open(
    WidgetTester tester,
    Widget page,
    Map<String, Object> responses,
  ) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(320, 844);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetPhysicalSize);
    final interceptor = InterceptorsWrapper(
      onRequest: (request, handler) {
        expect(responses, contains(request.path));
        handler.resolve(
          Response(requestOptions: request, data: responses[request.path]),
        );
      },
    );
    ApiClient.dio.interceptors.add(interceptor);
    addTearDown(() => ApiClient.dio.interceptors.remove(interceptor));
    await tester.pumpWidget(MaterialApp(theme: finStackTheme(), home: page));
    await tester.pumpAndSettle();
  }

  testWidgets('variable income filter keeps monthly totals and paise', (
    tester,
  ) async {
    await open(tester, const IncomePage(), {
      '/income': [
        {'title': 'Monthly salary', 'amount': 8500, 'payPattern': 'regular'},
        {'title': 'Art commissions', 'amount': 25.5, 'payPattern': 'variable'},
      ],
    });
    expect(find.text('₹8,525.50'), findsOneWidget);
    await tester.tap(
      find.descendant(
        of: find.byType(SegmentedButton<String>),
        matching: find.text('Variable'),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Art commissions'), findsOneWidget);
    expect(find.text('Monthly salary'), findsNothing);
    expect(find.text('₹8,525.50'), findsOneWidget);
  });

  testWidgets(
    'investment filter shows recorded values and the full portfolio total',
    (tester) async {
      await open(tester, const InvestmentsPage(), {
        '/investments': [
          {
            'stockName': 'Blue River',
            'investmentType': 'stock',
            'quantity': 20,
            'currentPrice': 200,
            'investedAmount': 1250,
            'valuedAmount': 1500.75,
          },
          {
            'assetName': 'Land',
            'investmentType': 'real_estate',
            'valuedAmount': 3000,
          },
        ],
        '/investments/summary': {
          'overall': {'totalCurrentValue': 4500.75, 'totalInvested': 2750},
          'byType': [
            {'investmentType': 'stock', 'totalCurrentValue': 1500.75},
          ],
        },
      });
      await tester.tap(find.textContaining('Stocks'));
      await tester.pumpAndSettle();
      expect(find.text('₹4,500.75'), findsOneWidget);
      expect(find.text('₹1,500.75'), findsOneWidget);
      expect(find.text('Land'), findsNothing);
    },
  );

  testWidgets('recent imports can be filtered without starting an upload', (
    tester,
  ) async {
    final bank = BankImport(
      onLedgerChanged: (_, _) => fail('Unexpected import'),
    );
    addTearDown(bank.dispose);
    await open(tester, ImportPageWidget(bankImport: bank), {
      '/imports/history': {
        'batches': [
          {
            'fileName': 'December statement.xlsx',
            'source': 'BANK_STATEMENT',
            'status': 'partial',
            'failed': 2,
          },
          {
            'fileName': 'Payment.png',
            'source': 'SCREENSHOT',
            'status': 'success',
          },
        ],
      },
    });
    await tester.tap(find.text('Recent imports'));
    await tester.pumpAndSettle();
    expect(find.textContaining('2 failed'), findsOneWidget);
    await tester.tap(find.text('Screenshots'));
    await tester.pumpAndSettle();
    expect(find.text('Payment.png'), findsOneWidget);
    expect(find.text('December statement.xlsx'), findsNothing);
  });
}
