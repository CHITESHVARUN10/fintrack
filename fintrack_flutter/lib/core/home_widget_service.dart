import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:home_widget/home_widget.dart';

import 'api_client.dart';
import 'format.dart';

/// Stores one complete ledger snapshot for both native widget hosts.
class FinStackWidgetService {
  static const appGroupId = 'group.com.example.fintrackFlutter';
  static const iosWidgetName = 'FinStackWidget';
  static const androidWidgetName = 'FinStackWidgetProvider';
  static const _snapshotKey = 'finstack_snapshot';
  static Future<void> _pending = Future.value();
  static int _generation = 0;

  static int get generation => _generation;

  static bool get _supported =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.iOS ||
          defaultTargetPlatform == TargetPlatform.android);

  static Future<void> configure() async {
    if (_supported && defaultTargetPlatform == TargetPlatform.iOS) {
      try {
        await HomeWidget.setAppGroupId(appGroupId);
      } catch (error) {
        debugPrint('FinStack widget group setup failed: $error');
      }
    }
  }

  static Future<bool> refreshFromData(Map data, {required int generation}) {
    if (generation != _generation || !_supported) return Future.value(false);
    final income = data['receivedIncomeThisMonth'] ?? data['monthlyIncome'];
    final spent = data['spentThisMonth'] ?? data['transactionSpendThisMonth'];
    if (income is! num ||
        spent is! num ||
        !income.isFinite ||
        !spent.isFinite) {
      return Future.value(false);
    }
    final now = DateTime.now().toUtc().add(
      const Duration(hours: 5, minutes: 30),
    );
    final incomePaise = (income * 100).round();
    final spentPaise = (spent * 100).round();
    final netPaise = incomePaise - spentPaise;
    return _publish(
      jsonEncode({
        'month': monthYearLabel(now),
        'period': '${now.year}-${now.month.toString().padLeft(2, '0')}',
        'income': inrPaise(incomePaise),
        'spent': inrPaise(spentPaise),
        'net': inrPaise(netPaise),
      }),
    );
  }

  static Future<bool> clear() {
    _generation++;
    return _publish(null);
  }

  static Future<bool> _publish(String? snapshot) {
    if (!_supported) return Future.value(false);
    final update = _pending.then((_) async {
      try {
        final saved = await HomeWidget.saveWidgetData<String>(
          _snapshotKey,
          snapshot,
        );
        if (saved != true) return false;
        return await HomeWidget.updateWidget(
              iOSName: iosWidgetName,
              androidName: androidWidgetName,
            ) ==
            true;
      } catch (error) {
        debugPrint('FinStack widget update failed: $error');
        return false;
      }
    });
    _pending = update.then((_) {});
    return update;
  }

  static Future<bool> refresh() async {
    final generation = _generation;
    try {
      final response = await ApiClient.dio.get<Map>('/dashboard');
      final data = response.data;
      if (generation == _generation && data != null) {
        return await refreshFromData(data, generation: generation);
      }
    } catch (error) {
      debugPrint('FinStack widget dashboard fetch failed: $error');
    }
    return false;
  }
}
