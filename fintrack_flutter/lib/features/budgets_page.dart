import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../theme/finstack_theme.dart';
import '../widgets/brutal.dart';
import '../widgets/ledger_heading.dart';
import '../widgets/finance_cover.dart';
import '../widgets/workspace.dart';
import '../core/format.dart';
import '../widgets/states.dart';

class BudgetsPage extends StatefulWidget {
  const BudgetsPage({super.key});
  @override
  State<BudgetsPage> createState() => _BudgetsPageState();
}

class _BudgetsPageState extends State<BudgetsPage> {
  List items = [];
  bool loading = true;
  bool saving = false;
  String? error;
  final amountCtrl = TextEditingController();
  String scope = 'FAMILY';
  String period = 'MONTHLY';
  final categoryCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    amountCtrl.dispose();
    categoryCtrl.dispose();
    super.dispose();
  }

  Future<void> load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final r = await ApiClient.dio.get('/budgets');
      if (!mounted) return;
      final payload = r.data;
      setState(
        () => items = payload is List ? payload : payload['items'] ?? [],
      );
    } catch (_) {
      if (mounted) {
        setState(
          () => error =
              'Could not load budgets. Check your connection and retry.',
        );
      }
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> save() async {
    final paise = parseRupeesToPaise(amountCtrl.text);
    if (paise == null) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Enter a budget amount')));
      return;
    }
    setState(() => saving = true);
    try {
      await ApiClient.dio.post(
        '/budgets',
        data: {
          'scope': scope,
          'category': scope == 'CATEGORY' && categoryCtrl.text.trim().isNotEmpty
              ? categoryCtrl.text.trim()
              : null,
          'period': period,
          'amountPaise': paise,
        },
      );
      if (!mounted) return;
      amountCtrl.clear();
      categoryCtrl.clear();
      await load();
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Budget saved')));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not save budget. Check your connection.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final budgets = items.whereType<Map>();
    final family = budgets
        .where((item) => item['scope'] == 'FAMILY')
        .firstOrNull;
    final remaining = _limit(family) - _spent(family);
    final near = budgets
        .where((item) => _limit(item) > 0 && _spent(item) / _limit(item) >= .7)
        .length;
    return WorkspaceScaffold(
      title: 'Budgets',
      body: loading
          ? const BrutalLoading(label: 'Loading budgets…', cards: 2)
          : error != null
          ? BrutalError(message: error!, onRetry: load)
          : RefreshIndicator(
              onRefresh: load,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(14, 14, 19, 24),
                children: [
                  FinanceCover(
                    label: family == null
                        ? 'Budgets'
                        : '${_title(family['period'])} family budget',
                    value: family == null
                        ? 'Spending limits'
                        : '${inrPaise(remaining.abs())} ${remaining < 0 ? 'over' : 'left'}',
                    color: ledgerLavender,
                    icon: Icons.track_changes_outlined,
                    detail: '${items.length} active · $near at 70% or more',
                    children: [
                      if (family != null)
                        FinanceRow(
                          label: 'Family spending',
                          amount: inrPaise(_spent(family)),
                          detail: 'Limit ${inrPaise(_limit(family))}',
                          icon: Icons.home_outlined,
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  BrutalCard(
                    padding: EdgeInsets.zero,
                    child: ExpansionTile(
                      initiallyExpanded: items.isEmpty,
                      title: const Text('New budget'),
                      leading: const Icon(Icons.add),
                      childrenPadding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          spacing: 10,
                          children: [
                            DropdownButtonFormField<String>(
                              initialValue: scope,
                              decoration: const InputDecoration(
                                labelText: 'Scope',
                              ),
                              items: const ['FAMILY', 'CATEGORY', 'MEMBER']
                                  .map(
                                    (value) => DropdownMenuItem(
                                      value: value,
                                      child: Text(_title(value)),
                                    ),
                                  )
                                  .toList(),
                              onChanged: (value) {
                                if (value != null) {
                                  setState(() => scope = value);
                                }
                              },
                            ),
                            DropdownButtonFormField<String>(
                              initialValue: period,
                              decoration: const InputDecoration(
                                labelText: 'Period',
                              ),
                              items: [
                                for (final option in [
                                  'WEEKLY',
                                  'MONTHLY',
                                  'YEARLY',
                                ])
                                  DropdownMenuItem(
                                    value: option,
                                    child: Text(_title(option)),
                                  ),
                              ],
                              onChanged: (value) {
                                if (value != null) {
                                  setState(() => period = value);
                                }
                              },
                            ),
                            if (scope == 'CATEGORY')
                              BrutalField(
                                label: 'Category',
                                controller: categoryCtrl,
                                hint: 'e.g. Dining, Travel',
                              ),
                            BrutalField(
                              label: 'Amount ₹',
                              controller: amountCtrl,
                              hint: 'e.g. 5000',
                              keyboardType:
                                  const TextInputType.numberWithOptions(
                                    decimal: true,
                                  ),
                            ),
                            BrutalButton(
                              label: saving ? 'Saving…' : 'Save budget',
                              block: true,
                              onPressed: saving ? null : save,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 13),
                  if (items.isEmpty)
                    const BrutalEmpty(
                      icon: Icons.savings_outlined,
                      message:
                          'No budgets yet. Create one above to start tracking a spending limit.',
                    )
                  else
                    for (final item in items.whereType<Map>())
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _budgetCard(item),
                      ),
                ],
              ),
            ),
    );
  }

  num _limit(Map? item) => num.tryParse('${item?['amountPaise']}') ?? 0;
  num _spent(Map? item) => num.tryParse('${item?['spentPaise']}') ?? 0;

  String _title(Object? value) {
    final text = '${value ?? ''}';
    return text.isEmpty ? '—' : text[0] + text.substring(1).toLowerCase();
  }

  Widget _budgetCard(Map item) {
    final limit = _limit(item);
    final spent = _spent(item);
    final ratio = limit > 0 ? spent / limit : 0.0;
    final category = '${item['category'] ?? ''}';
    final left = limit - spent;
    final used = '${(ratio * 100).round()}% used';
    final fill = ratio >= 1
        ? const Color(0xffff8866)
        : ratio >= .7
        ? const Color(0xffffdf38)
        : reportGreen;
    return BrutalCard(
      shadow: 3,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 9,
        children: [
          Wrap(
            spacing: 10,
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(
                category.isEmpty ? _title(item['scope']) : category,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              Text(_title(item['period']), style: FinStackType.caption),
            ],
          ),
          Wrap(
            spacing: 10,
            alignment: WrapAlignment.spaceBetween,
            children: [
              Text(
                '${inrPaise(left.abs())} ${left < 0 ? 'over' : 'left'}',
                style: FinStackType.amount.copyWith(fontSize: 16),
              ),
              Text(used, style: Theme.of(context).textTheme.labelLarge),
            ],
          ),
          ExcludeSemantics(
            child: Container(
              decoration: brutal(
                color: FinStackColors.surfaceContainer,
                border: 1.5,
                shadow: 0,
              ),
              child: TweenAnimationBuilder<double>(
                duration: MediaQuery.disableAnimationsOf(context)
                    ? Duration.zero
                    : const Duration(milliseconds: 420),
                curve: Curves.easeOutCubic,
                tween: Tween(begin: 0, end: ratio.clamp(0.0, 1.0)),
                builder: (_, value, _) => LinearProgressIndicator(
                  value: value,
                  minHeight: 12,
                  color: fill,
                  backgroundColor: FinStackColors.surfaceContainer,
                ),
              ),
            ),
          ),
          Wrap(
            spacing: 8,
            alignment: WrapAlignment.spaceBetween,
            children: [
              Text('Spent ${inrPaise(spent)}'),
              Text('Limit ${inrPaise(limit)}'),
            ],
          ),
        ],
      ),
    );
  }
}
