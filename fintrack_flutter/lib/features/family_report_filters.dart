import 'package:flutter/material.dart';

import '../core/format.dart';
import '../theme/finstack_theme.dart';
import '../widgets/brutal.dart';

class FamilyReportFilters {
  const FamilyReportFilters(
    this.range, {
    this.members = const {},
    this.modes = const {},
    this.category = '',
  });

  final DateTimeRange range;
  final Set<String> members;
  final Set<String> modes;
  final String category;

  Map<String, String> get query => {
    'from': range.start.toIso8601String().split('T').first,
    'to': range.end.toIso8601String().split('T').first,
    if (members.isNotEmpty) 'members': members.join(','),
    if (modes.isNotEmpty) 'modes': modes.join(','),
    if (category.isNotEmpty) 'categories': category,
  };

  factory FamilyReportFilters.current() =>
      FamilyReportFilters(_presets().values.first);
}

Map<String, DateTimeRange> _presets() {
  final today = DateUtils.dateOnly(DateTime.now());
  DateTime day(int offset) =>
      DateTime(today.year, today.month, today.day + offset);
  return {
    'Month to date': DateTimeRange(
      start: DateTime(today.year, today.month),
      end: today,
    ),
    'Last month': DateTimeRange(
      start: DateTime(today.year, today.month - 1),
      end: DateTime(today.year, today.month, 0),
    ),
    'Last 7 days': DateTimeRange(start: day(-6), end: today),
    'Last 30 days': DateTimeRange(start: day(-29), end: today),
  };
}

class FamilyReportFilterSheet extends StatefulWidget {
  const FamilyReportFilterSheet({
    super.key,
    required this.applied,
    required this.members,
    required this.categories,
  });
  final FamilyReportFilters applied;
  final Map<String, String> members;
  final List<String> categories;

  @override
  State<FamilyReportFilterSheet> createState() =>
      _FamilyReportFilterSheetState();
}

class _FamilyReportFilterSheetState extends State<FamilyReportFilterSheet> {
  late DateTimeRange range = widget.applied.range;
  late String category = widget.applied.category;
  late Set<String> members = {...widget.applied.members};
  late Set<String> modes = {...widget.applied.modes};
  static const firstYear = 2020;
  int get lastYear => DateTime.now().year + 5;

  Future<void> _pickMonth() async {
    var year = range.start.year;
    final selected = await showDialog<DateTime>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, rebuild) => AlertDialog(
          title: const Text('Specific month'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButton<int>(
                  isExpanded: true,
                  value: year,
                  items: [
                    for (int y = lastYear; y >= firstYear; y--)
                      DropdownMenuItem(value: y, child: Text('$y')),
                  ],
                  onChanged: (value) {
                    if (value != null) rebuild(() => year = value);
                  },
                ),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    for (var month = 1; month <= 12; month++)
                      OutlinedButton(
                        onPressed: () =>
                            Navigator.pop(context, DateTime(year, month)),
                        child: Text(
                          monthYearLabel(
                            DateTime(year, month),
                          ).split(' ').first,
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
          ],
        ),
      ),
    );
    if (!mounted || selected == null) return;
    setState(
      () => range = DateTimeRange(
        start: selected,
        end: DateTime(selected.year, selected.month + 1, 0),
      ),
    );
  }

  Future<void> _pickDates() async {
    final selected = await showDateRangePicker(
      context: context,
      firstDate: DateTime(firstYear),
      lastDate: DateTime(lastYear, 12, 31),
      initialDateRange: range,
    );
    if (mounted && selected != null) setState(() => range = selected);
  }

  Widget _heading(String value) => Padding(
    padding: const EdgeInsets.only(top: 15, bottom: 5),
    child: Text(value, style: Theme.of(context).textTheme.titleMedium),
  );

  Widget _choices(Map<String, String> options, Set<String> selected) => Wrap(
    spacing: 6,
    children: [
      ChoiceChip(
        label: const Text('All'),
        selected: selected.isEmpty,
        onSelected: (_) => setState(selected.clear),
      ),
      for (final entry in options.entries)
        FilterChip(
          label: Text(entry.value),
          selected: selected.contains(entry.key),
          onSelected: (include) => setState(() {
            if (include) {
              selected.add(entry.key);
            } else {
              selected.remove(entry.key);
            }
          }),
        ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final presets = _presets();
    final validRange =
        DateTime.utc(range.end.year, range.end.month, range.end.day)
            .difference(
              DateTime.utc(
                range.start.year,
                range.start.month,
                range.start.day,
              ),
            )
            .inDays <=
        365;
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Report filters',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  tooltip: 'Close filters',
                  icon: const Icon(Icons.close),
                ),
              ],
            ),
            Flexible(
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _heading('Reporting period'),
                    Wrap(
                      spacing: 6,
                      children: [
                        for (final entry in presets.entries)
                          ChoiceChip(
                            label: Text(entry.key),
                            selected: range == entry.value,
                            onSelected: (_) =>
                                setState(() => range = entry.value),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      children: [
                        OutlinedButton.icon(
                          onPressed: _pickMonth,
                          icon: const Icon(Icons.calendar_month_outlined),
                          label: const Text('Specific month'),
                        ),
                        OutlinedButton.icon(
                          onPressed: _pickDates,
                          icon: const Icon(Icons.date_range),
                          label: const Text('Custom dates'),
                        ),
                      ],
                    ),
                    Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Text(
                        '${dateLabel(range.start)} – ${dateLabel(range.end)}',
                        style: FinStackType.caption,
                      ),
                    ),
                    if (!validRange)
                      Text(
                        'Choose dates at most 365 days apart.',
                        style: TextStyle(
                          color: FinStackColors.onErrorContainer,
                        ),
                      ),
                    _heading('Category'),
                    DropdownButtonFormField<String>(
                      initialValue: category,
                      isExpanded: true,
                      items: [
                        const DropdownMenuItem(
                          value: '',
                          child: Text('All categories'),
                        ),
                        for (final item in widget.categories)
                          DropdownMenuItem(value: item, child: Text(item)),
                      ],
                      onChanged: (value) =>
                          setState(() => category = value ?? ''),
                    ),
                    _heading('Members'),
                    if (widget.members.isEmpty)
                      const Text('No family members available.')
                    else
                      _choices(widget.members, members),
                    _heading('Payment modes'),
                    _choices(const {
                      'UPI': 'UPI',
                      'BANK': 'Bank',
                      'CARD': 'Card',
                      'CASH': 'Cash',
                      'OTHER': 'Other',
                    }, modes),
                  ],
                ),
              ),
            ),
            const Divider(),
            Row(
              children: [
                TextButton(
                  onPressed: () =>
                      Navigator.pop(context, FamilyReportFilters.current()),
                  child: const Text('Reset filters'),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: BrutalButton(
                    label: 'Apply filters',
                    onPressed: validRange
                        ? () => Navigator.pop(
                            context,
                            FamilyReportFilters(
                              range,
                              members: members,
                              modes: modes,
                              category: category,
                            ),
                          )
                        : null,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
