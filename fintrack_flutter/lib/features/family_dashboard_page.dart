import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import '../core/api_client.dart';
import '../core/format.dart';
import '../core/ledger_categories.dart';
import '../widgets/ledger_heading.dart';
import 'family_report_filters.dart';
import '../core/vendor_name.dart';
import '../theme/finstack_theme.dart';
import '../widgets/brutal.dart';
import '../widgets/states.dart';

class FamilyDashboardPage extends StatefulWidget {
  const FamilyDashboardPage({super.key});
  @override
  State<FamilyDashboardPage> createState() => _FamilyDashboardPageState();
}

/// Safe substring helpers — fl_chart calls title builders with fractional
/// values and backend labels/dates can be shorter than expected.
String _safeTrunc(String s, int n) => s.length <= n ? s : s.substring(0, n);
String _safeRange(String s, int start, [int? end]) {
  if (s.length <= start) return s;
  final e = end ?? s.length;
  return s.substring(start, e > s.length ? s.length : e);
}

class _FamilyDashboardPageState extends State<FamilyDashboardPage> {
  Map? data;
  bool loading = true;
  String? error;
  var filters = FamilyReportFilters.current();
  final categories = {...ledgerCategories};
  final members = <String, String>{};
  int request = 0;

  @override
  void initState() {
    super.initState();
    fetchMembers();
    loadLedgerCategories().then((saved) {
      if (mounted) setState(() => categories.addAll(saved));
    });
    load();
  }

  Future<void> fetchMembers() async {
    try {
      final me = await ApiClient.dio.get('/families/me');
      final fid = me.data['family']?['_id'];
      if (fid == null) return;
      final res = await ApiClient.dio.get('/families/$fid/members');
      if (!mounted) return;
      setState(() {
        for (final m in (res.data['members'] as List? ?? []).whereType<Map>()) {
          final id = m['id'] ?? m['_id'];
          if (id != null) {
            members['$id'] = '${m['name'] ?? m['email'] ?? 'Member'}';
          }
        }
      });
    } catch (_) {}
  }

  Future<void> load() async {
    final version = ++request;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final res = await ApiClient.dio.get(
        '/analytics/family',
        queryParameters: filters.query,
      );
      if (!mounted || request != version) return;
      setState(() {
        data = res.data;
        for (final row
            in (data?['byCategory'] as List? ?? []).whereType<Map>()) {
          if (row['category'] is String && row['category'] != '') {
            categories.add(row['category']);
          }
        }
        loading = false;
      });
    } catch (_) {
      if (!mounted || request != version) return;
      setState(() {
        loading = false;
        error =
            'Could not load family analytics. Check your connection and retry.';
      });
    }
  }

  Future<void> _openFilters() async {
    final selected = await showModalBottomSheet<FamilyReportFilters>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => FamilyReportFilterSheet(
        applied: filters,
        members: members,
        categories: categories.toList()..sort(),
      ),
    );
    if (!mounted || selected == null) return;
    filters = selected;
    await load();
  }

  @override
  Widget build(BuildContext context) {
    final s = data?['summary'];
    final timeSeries = (data?['timeSeries'] as List?) ?? [];
    final byCategory = (data?['byCategory'] as List?) ?? [];
    final byMember = (data?['byMember'] as List?) ?? [];
    final topVendors = (data?['topVendors'] as List?) ?? [];
    final heatmap = (data?['heatmap'] as List?) ?? [];
    final peak = data?['highestDay'];
    final highestDay = peak is Map && (peak['spendPaise'] as num? ?? 0) > 0
        ? peak
        : null;
    double daySpend(Map item) => double.tryParse('${item['spendPaise']}') ?? 0;
    final maxSpend = heatmap
        .whereType<Map>()
        .map(daySpend)
        .fold<double>(0, (max, spend) => spend > max ? spend : max);

    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 19, 26),
      children: [
        LedgerHeading(
          title: 'Household spending',
          color: reportGreen,
          icon: Icons.home_work_outlined,
          period:
              '${dateLabel(filters.range.start)} – ${dateLabel(filters.range.end)}',
          footer: Container(
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: FinStackColors.border)),
            ),
            child: ListTile(
              leading: const Icon(Icons.tune),
              title: const Text('Report filters'),
              subtitle: Text(
                [
                  if (filters.category.isNotEmpty) filters.category,
                  ...filters.members.map((id) => members[id] ?? 'Member'),
                  ...filters.modes,
                  if (filters.category.isEmpty &&
                      filters.members.isEmpty &&
                      filters.modes.isEmpty)
                    'All members, categories and payment modes',
                ].join(' · '),
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: _openFilters,
            ),
          ),
        ),
        const SizedBox(height: 16),
        if (loading)
          BrutalCard(
            child: Row(
              children: [
                SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(
                    strokeWidth: 3,
                    color: FinStackColors.onSurface,
                  ),
                ),
                SizedBox(width: 10),
                Text(
                  'Loading analytics…',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ],
            ),
          )
        else if (error != null)
          BrutalCard(
            color: FinStackColors.errorContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  error!,
                  style: TextStyle(
                    color: FinStackColors.onErrorContainer,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                BrutalButton(
                  label: 'Retry',
                  icon: Icons.refresh,
                  onPressed: load,
                ),
              ],
            ),
          )
        else if (data == null)
          const BrutalEmpty(
            message: 'No data yet. Join a family and add transactions.',
          )
        else ...[
          BrutalCard(
            padding: EdgeInsets.zero,
            child: LayoutBuilder(
              builder: (context, constraints) {
                final columns = constraints.maxWidth >= 650 ? 4 : 2;
                return Wrap(
                  children: [
                    for (final (label, value) in [
                      (
                        'Actual spend',
                        inrPaise((s?['actualExpenditurePaise'] ?? 0) as num),
                      ),
                      ('Daily average', inr((data?['avgDaily'] ?? 0) as num)),
                      ('Transactions', '${data?['totalCount'] ?? 0}'),
                      (
                        'Highest spend day',
                        highestDay?['date']?.toString() ?? '—',
                      ),
                    ])
                      SizedBox(
                        width: constraints.maxWidth / columns,
                        child: _Kpi(label: label, value: value),
                      ),
                  ],
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          if ((data?['monthlyArea'] as List?)?.isNotEmpty == true) ...[
            _CashFlow(
              months: (data!['monthlyArea'] as List).whereType<Map>().toList(),
            ),
            const SizedBox(height: 12),
          ],
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const BrutalSectionTitle(
                  title: 'Spend over time',
                  accent: FinStackColors.chartTeal,
                ),
                const SizedBox(height: 12),
                Builder(
                  builder: (context) {
                    final spots = <FlSpot>[
                      for (int i = 0; i < timeSeries.length; i++)
                        FlSpot(
                          i.toDouble(),
                          (timeSeries[i]['spend'] as num).toDouble(),
                        ),
                    ];
                    return SizedBox(
                      height: timeSeries.isEmpty ? 96 : 180,
                      child: timeSeries.isEmpty
                          ? const Center(child: Text('No spend in range'))
                          : LineChart(
                              LineChartData(
                                gridData: FlGridData(
                                  show: true,
                                  drawVerticalLine: false,
                                  getDrawingHorizontalLine: (v) => FlLine(
                                    color: FinStackColors.chartGrid,
                                    strokeWidth: 1,
                                    dashArray: [2, 6],
                                  ),
                                ),
                                borderData: FlBorderData(show: false),
                                titlesData: FlTitlesData(
                                  show: true,
                                  bottomTitles: AxisTitles(
                                    sideTitles: SideTitles(
                                      showTitles: true,
                                      reservedSize: 24,
                                      interval: 1,
                                      getTitlesWidget: (v, meta) {
                                        final i = v.toInt();
                                        final stride = (timeSeries.length / 5)
                                            .ceil();
                                        if (v != i.toDouble() ||
                                            i < 0 ||
                                            i >= timeSeries.length ||
                                            (i % stride != 0 &&
                                                i != timeSeries.length - 1)) {
                                          return const SizedBox();
                                        }
                                        return Text(
                                          _safeRange(
                                            timeSeries[i]['date'].toString(),
                                            5,
                                            10,
                                          ),
                                          style: FinStackType.caption.copyWith(
                                            fontSize: 8,
                                          ),
                                        );
                                      },
                                    ),
                                  ),
                                  leftTitles: AxisTitles(
                                    sideTitles: SideTitles(
                                      showTitles: true,
                                      reservedSize: 42,
                                      getTitlesWidget: (v, meta) => Text(
                                        compactInr(v),
                                        style: const TextStyle(fontSize: 8),
                                      ),
                                    ),
                                  ),
                                  topTitles: const AxisTitles(
                                    sideTitles: SideTitles(showTitles: false),
                                  ),
                                  rightTitles: const AxisTitles(
                                    sideTitles: SideTitles(showTitles: false),
                                  ),
                                ),
                                lineBarsData: [
                                  LineChartBarData(
                                    spots: spots,
                                    isCurved: true,
                                    curveSmoothness: 0.28,
                                    color: FinStackColors.chartTeal,
                                    barWidth: 2.8,
                                    isStrokeCapRound: true,
                                    dotData: const FlDotData(show: false),
                                    belowBarData: BarAreaData(
                                      show: true,
                                      gradient: LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [
                                          FinStackColors.chartTeal.withValues(
                                            alpha: 0.30,
                                          ),
                                          FinStackColors.chartTeal.withValues(
                                            alpha: 0.01,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              duration: const Duration(milliseconds: 450),
                              curve: Curves.easeOutCubic,
                            ),
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const BrutalSectionTitle(
                  title: 'By category',
                  accent: FinStackColors.accentPink,
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: byCategory.isEmpty ? 72 : 180,
                  child: byCategory.isEmpty
                      ? const Center(child: Text('No data'))
                      : BarChart(
                          BarChartData(
                            gridData: FlGridData(
                              show: true,
                              drawVerticalLine: false,
                              getDrawingHorizontalLine: (v) => FlLine(
                                color: FinStackColors.chartGrid,
                                strokeWidth: 1,
                                dashArray: [2, 6],
                              ),
                            ),
                            borderData: FlBorderData(show: false),
                            titlesData: FlTitlesData(
                              bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                  showTitles: true,
                                  interval: 1,
                                  getTitlesWidget: (v, meta) {
                                    final i = v.toInt();
                                    if (v != i.toDouble() ||
                                        i < 0 ||
                                        i >= byCategory.length) {
                                      return const SizedBox();
                                    }
                                    return Padding(
                                      padding: const EdgeInsets.only(top: 4),
                                      child: Text(
                                        _safeTrunc(
                                          byCategory[i]['category'].toString(),
                                          6,
                                        ),
                                        style: const TextStyle(fontSize: 8),
                                      ),
                                    );
                                  },
                                ),
                              ),
                              leftTitles: AxisTitles(
                                sideTitles: SideTitles(
                                  showTitles: true,
                                  reservedSize: 42,
                                  getTitlesWidget: (v, meta) => Text(
                                    compactInr(v),
                                    style: const TextStyle(fontSize: 8),
                                  ),
                                ),
                              ),
                              topTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              rightTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                            ),
                            barGroups: [
                              for (int i = 0; i < byCategory.length; i++)
                                BarChartGroupData(
                                  x: i,
                                  barRods: [
                                    BarChartRodData(
                                      toY: (byCategory[i]['spend'] as num)
                                          .toDouble(),
                                      width: 12,
                                      color: FinStackColors.brandYellow,
                                      borderRadius: const BorderRadius.vertical(
                                        top: Radius.circular(3),
                                      ),
                                      borderSide: BorderSide(
                                        color: FinStackColors.onSurface,
                                        width: 1.5,
                                      ),
                                    ),
                                  ],
                                ),
                            ],
                          ),
                          duration: const Duration(milliseconds: 450),
                          curve: Curves.easeOutCubic,
                        ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const BrutalSectionTitle(
                  title: 'By member',
                  accent: FinStackColors.tertiary,
                ),
                const SizedBox(height: 8),
                ...byMember.map(
                  (m) => Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.all(8),
                    decoration: brutal(border: 2, shadow: 2),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            m['name'].toString(),
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 12,
                            ),
                          ),
                        ),
                        Text(
                          inrPaise(
                            (m['spendPaise'] as num?) ??
                                ((m['spend'] as num?) ?? 0) * 100,
                          ),
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
                if (byMember.isEmpty)
                  const Text('No data', style: TextStyle(fontSize: 12)),
              ],
            ),
          ),
          const SizedBox(height: 12),
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const BrutalSectionTitle(
                  title: 'Top vendors',
                  accent: FinStackColors.accentOrange,
                ),
                const SizedBox(height: 8),
                ...topVendors.map(
                  (v) => Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      border: Border.all(
                        width: 2,
                        color: FinStackColors.onSurface,
                      ),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            readableVendorName(v['vendor'].toString()),
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        Text(
                          '${inr((v['spend'] as num?) ?? 0)} ×${v['count']}',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
                if (topVendors.isEmpty) const Text('No vendors'),
              ],
            ),
          ),
          const SizedBox(height: 12),
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const BrutalSectionTitle(
                  title: 'Daily heatmap',
                  accent: FinStackColors.brandYellow,
                ),
                const SizedBox(height: 8),
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 7,
                    crossAxisSpacing: 4,
                    mainAxisSpacing: 4,
                  ),
                  itemCount: heatmap.length,
                  itemBuilder: (c, i) {
                    final h = heatmap[i];
                    final ratio = maxSpend > 0
                        ? daySpend(h as Map) / maxSpend
                        : 0;
                    final bg = ratio > 0.66
                        ? FinStackColors.onSurface
                        : ratio > 0.33
                        ? const Color(0xFF6B6A5E)
                        : FinStackColors.surfaceContainer;
                    final fg = FinStackColors.inkOn(bg);
                    final isMax =
                        highestDay != null && h['date'] == highestDay['date'];
                    return Container(
                      decoration: BoxDecoration(
                        color: bg,
                        border: Border.all(
                          width: isMax ? 3 : 1.5,
                          color: isMax
                              ? FinStackColors.brandYellow
                              : FinStackColors.onSurface,
                        ),
                      ),
                      child: Center(
                        child: Text(
                          _safeRange(h['date'].toString(), 5, 10),
                          style: TextStyle(
                            fontFamily: FinStackType.mono,
                            fontSize: 8,
                            color: fg,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 16),
        Text(
          'Other members’ spending appears for months they share. Manage your months in Profile → Privacy & sharing.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }
}

class _Kpi extends StatelessWidget {
  final String label;
  final String value;
  const _Kpi({required this.label, required this.value});
  @override
  Widget build(BuildContext context) {
    final fill = label == 'Actual spend'
        ? Color.alphaBlend(
            receiptPaper.withValues(alpha: .28),
            FinStackColors.surface,
          )
        : FinStackColors.surface;
    final ink = FinStackColors.inkOn(fill);
    return Container(
      decoration: BoxDecoration(
        color: fill,
        border: Border.all(color: FinStackColors.outlineVariant, width: .5),
      ),
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(color: ink),
          ),
          const SizedBox(height: 6),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(value, style: FinStackType.amount.copyWith(color: ink)),
          ),
        ],
      ),
    );
  }
}

class _CashFlow extends StatelessWidget {
  const _CashFlow({required this.months});
  final List<Map> months;

  @override
  Widget build(BuildContext context) {
    final income = months.fold<num>(
      0,
      (sum, m) => sum + ((m['incomePaise'] as num?) ?? 0),
    );
    final expense = months.fold<num>(
      0,
      (sum, m) => sum + ((m['expensePaise'] as num?) ?? 0),
    );
    final largest = income > expense ? income : expense;
    return BrutalCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Income and expenses',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          for (final (label, value, color) in [
            ('Income', income, reportGreen),
            ('Expenses', expense, ledgerLavender),
          ]) ...[
            const SizedBox(height: 10),
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              spacing: 8,
              children: [
                Text(label),
                Text(
                  inrPaise(value),
                  style: FinStackType.amount.copyWith(fontSize: 15),
                ),
              ],
            ),
            const SizedBox(height: 4),
            LinearProgressIndicator(
              value: largest > 0 ? (value / largest).clamp(0.0, 1.0) : 0,
              color: color,
              backgroundColor: FinStackColors.surfaceVariant,
              minHeight: 8,
            ),
          ],
        ],
      ),
    );
  }
}
