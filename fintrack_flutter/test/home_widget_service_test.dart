import 'dart:convert';

import 'package:fintrack_flutter/core/home_widget_service.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'widget uses Home actuals and signed-out requests cannot restore them',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.android;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      const channel = MethodChannel('home_widget');
      final messenger =
          TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      final writes = <String?>[];
      messenger.setMockMethodCallHandler(channel, (call) async {
        if (call.method == 'saveWidgetData') {
          writes.add((call.arguments as Map)['data'] as String?);
        }
        return true;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      final generation = FinStackWidgetService.generation;
      const data = {
        'receivedIncomeThisMonth': 30012.25,
        'spentThisMonth': 12770.50,
        'monthlyIncome': 28800,
        'monthlyObligations': 8300,
      };
      await FinStackWidgetService.refreshFromData(data, generation: generation);
      final snapshot = jsonDecode(writes.single!) as Map;
      expect(snapshot['income'], '₹30,012.25');
      expect(snapshot['spent'], '₹12,770.50');
      expect(snapshot['net'], '₹17,241.75');
      await FinStackWidgetService.clear();
      await FinStackWidgetService.refreshFromData(data, generation: generation);
      expect(writes, hasLength(2));
      expect(writes.last, isNull);
    },
  );
}
