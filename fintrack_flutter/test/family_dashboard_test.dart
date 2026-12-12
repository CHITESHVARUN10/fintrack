import 'package:dio/dio.dart';
import 'package:fintrack_flutter/core/api_client.dart';
import 'package:fintrack_flutter/features/family_dashboard_page.dart';
import 'package:fintrack_flutter/theme/finstack_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets(
    'report applies a calendar month and combined filters only on confirm',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(360, 740);
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final queries = <Map<String, dynamic>>[];
      final api = InterceptorsWrapper(
        onRequest: (request, handler) {
          final data = switch (request.path) {
            '/families/me' => {
              'family': {'_id': 'home'},
            },
            '/families/home/members' => {
              'members': [
                {'id': 'member1', 'name': 'Maya'},
              ],
            },
            '/recipients/categories' => {
              'categories': ['Art supplies'],
            },
            '/analytics/family' => <String, dynamic>{},
            _ => throw StateError(request.path),
          };
          if (request.path == '/analytics/family') {
            queries.add(request.queryParameters);
          }
          handler.resolve(Response(requestOptions: request, data: data));
        },
      );
      ApiClient.dio.interceptors.add(api);
      addTearDown(() => ApiClient.dio.interceptors.remove(api));
      await tester.pumpWidget(
        MaterialApp(
          theme: finStackTheme(),
          home: const Scaffold(body: FamilyDashboardPage()),
        ),
      );
      await tester.pumpAndSettle();
      Future<void> tap(Finder target) async {
        await tester.ensureVisible(target);
        await tester.tap(target);
        await tester.pumpAndSettle();
      }

      await tap(find.text('Report filters'));
      await tap(find.text('Last 7 days'));
      await tap(find.byTooltip('Close filters'));
      expect(queries, hasLength(1));

      await tap(find.text('Report filters'));
      await tap(find.text('Specific month'));
      await tap(find.byType(DropdownButton<int>));
      await tap(find.text('2024').last);
      await tap(find.text('Feb'));
      await tap(find.text('All categories'));
      await tap(find.text('Art supplies').last);
      await tap(find.text('Maya'));
      await tap(find.text('Bank'));
      await tap(find.text('APPLY FILTERS'));
      expect(queries.last, {
        'from': '2024-02-01',
        'to': '2024-02-29',
        'members': 'member1',
        'modes': 'BANK',
        'categories': 'Art supplies',
      });
      expect(find.text('01/02/2024 – 29/02/2024'), findsOneWidget);

      await tap(find.text('Report filters'));
      await tap(find.text('Reset filters'));
      expect(queries.last, queries.first);
    },
  );
}
