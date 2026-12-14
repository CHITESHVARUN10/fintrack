import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../theme/finstack_theme.dart';
import '../widgets/brutal.dart';
import '../widgets/ledger_heading.dart';
import '../widgets/finance_cover.dart';
import '../core/format.dart';
import '../widgets/workspace.dart';

/// Generates PDF and Excel reports and hands them to the platform.
class ReportsPage extends StatefulWidget {
  const ReportsPage({super.key});
  @override
  State<ReportsPage> createState() => _ReportsPageState();
}

class _ReportDef {
  final String kind;
  final String title;
  final String desc;
  const _ReportDef(this.kind, this.title, this.desc);
}

class _ReportFile {
  final String name;
  final String mimeType;
  final Uint8List bytes;
  const _ReportFile(this.name, this.mimeType, this.bytes);
}

const _reportKinds = [
  _ReportDef(
    'monthly',
    'Monthly Summary',
    'Income, obligations & expenses for one month.',
  ),
  _ReportDef(
    'annual',
    'Annual Summary',
    'Full-year income, obligations & trends.',
  ),
  _ReportDef(
    'category',
    'Category Breakdown',
    'Spending by category over a date range.',
  ),
  _ReportDef(
    'tax',
    'Tax Summary',
    'Deductions, liabilities and tax regime comparison.',
  ),
  _ReportDef(
    'family',
    'Family Report',
    'Spending by member, category, vendor and payment mode.',
  ),
];

class _ReportsPageState extends State<ReportsPage> {
  int month = DateTime.now().month;
  var selected = _reportKinds.first;
  late final TextEditingController yearCtrl;
  late DateTimeRange range;
  String format = 'pdf';
  static const _previewChannel = MethodChannel('finstack/report_preview');
  final Map<String, String> status = {};
  final Map<String, _ReportFile> _files = {};
  bool _opening = false;

  bool get _supportsPreview =>
      !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;
  final Set<String> busy = {};

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    yearCtrl = TextEditingController(text: '${now.year}');
    range = DateTimeRange(
      start: DateTime(now.year, now.month),
      end: DateTime(now.year, now.month, now.day),
    );
  }

  @override
  void dispose() {
    yearCtrl.dispose();
    super.dispose();
  }

  Future<void> _chooseRange() async {
    dismissKeyboard(context);
    final dates = await showDateRangePicker(
      context: context,
      initialDateRange: range,
      firstDate: DateTime(1900),
      lastDate: DateTime(9999, 12, 31),
    );
    if (mounted && dates != null) setState(() => range = dates);
  }

  Map<String, dynamic> _paramsFor(String kind) {
    if (kind == 'family' || kind == 'category') {
      return {
        'from': range.start.toIso8601String().split('T').first,
        'to': range.end.toIso8601String().split('T').first,
      };
    }
    return {
      'year': int.tryParse(yearCtrl.text.trim()),
      if (kind == 'monthly') 'month': month,
    };
  }

  Future<void> generate(String kind) async {
    if (busy.contains(kind)) return;
    dismissKeyboard(context);
    final params = _paramsFor(kind);
    final year = params['year'] as int?;
    if (params.containsKey('year') &&
        (year == null || year < 1000 || year > 9999)) {
      setState(() => status[kind] = 'Enter a four-digit year.');
      return;
    }
    final excel = kind != 'tax' && format == 'excel';
    final extension = excel ? 'xlsx' : 'pdf';
    final mimeType = excel
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'application/pdf';
    setState(() {
      busy.add(kind);
      status.remove(kind);
    });
    try {
      final res = await ApiClient.dio.get<List<int>>(
        '/reports/$kind',
        queryParameters: {...params, 'format': excel ? 'excel' : 'pdf'},
        options: Options(responseType: ResponseType.bytes),
      );
      if (!mounted) return;
      final bytes = res.data;
      final contentType = res.headers
          .value('content-type')
          ?.split(';')
          .first
          .trim();
      if (bytes == null || bytes.isEmpty || contentType != mimeType) {
        setState(() => status[kind] = _reportError(bytes));
        return;
      }
      final suppliedName = RegExp(
        r'filename="([^"]+)"',
        caseSensitive: false,
      ).firstMatch(res.headers.value('content-disposition') ?? '')?.group(1);
      final name =
          suppliedName != null &&
              RegExp(
                r'^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$',
              ).hasMatch(suppliedName) &&
              suppliedName.toLowerCase().endsWith('.$extension')
          ? suppliedName
          : 'finstack-$kind-report.$extension';
      setState(
        () => _files[kind] = _ReportFile(
          name,
          mimeType,
          Uint8List.fromList(bytes),
        ),
      );
    } on DioException catch (error) {
      if (mounted) {
        setState(() => status[kind] = _reportError(error.response?.data));
      }
    } catch (_) {
      if (mounted) setState(() => status[kind] = _reportError(null));
    } finally {
      if (mounted) setState(() => busy.remove(kind));
    }
  }

  String _reportError(Object? response) {
    try {
      final data = response is List<int>
          ? jsonDecode(utf8.decode(response))
          : response;
      if (data is Map && data['error'] is String) {
        return data['error'] as String;
      }
    } on FormatException {
      // The server may return a plain-text or HTML error.
    }
    return 'Could not generate the report. Check the dates and try again.';
  }

  Future<void> _openReport(
    BuildContext buttonContext,
    _ReportFile file, {
    bool preview = false,
  }) async {
    if (_opening) return;
    final box = buttonContext.findRenderObject() as RenderBox?;
    final origin = box == null
        ? null
        : box.localToGlobal(Offset.zero) & box.size;
    setState(() => _opening = true);
    try {
      if (preview) {
        await _previewChannel.invokeMethod<void>('preview', {
          'name': file.name,
          'bytes': file.bytes,
        });
      } else {
        await SharePlus.instance.share(
          ShareParams(
            files: [XFile.fromData(file.bytes, mimeType: file.mimeType)],
            fileNameOverrides: [file.name],
            sharePositionOrigin: origin,
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              preview
                  ? 'Could not preview this file. You can still share or save it.'
                  : 'Could not open sharing. Try sharing the report again.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _opening = false);
    }
  }

  Widget _reportCard(_ReportDef report) {
    final file = _files[report.kind];
    final generating = busy.contains(report.kind);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (generating) ...[
          const LinearProgressIndicator(semanticsLabel: 'Generating report'),
          const SizedBox(height: 8),
          const Text('Generating report…'),
        ] else ...[
          if (status[report.kind] case final message?) ...[
            Semantics(liveRegion: true, child: Text(message)),
            const SizedBox(height: 8),
          ],
          if (file != null) ...[
            Semantics(
              liveRegion: true,
              child: Text(
                file.name,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(height: 8),
          ],
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (file != null) ...[
                Builder(
                  builder: (buttonContext) => OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(48, 48),
                      backgroundColor: FinStackColors.accentSurface,
                    ),
                    onPressed: _opening
                        ? null
                        : () => _openReport(buttonContext, file),
                    icon: const Icon(Icons.ios_share, size: 18),
                    label: const Text('Share or save'),
                  ),
                ),
                if (_supportsPreview)
                  Builder(
                    builder: (buttonContext) => OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(48, 48),
                      ),
                      onPressed: _opening
                          ? null
                          : () =>
                                _openReport(buttonContext, file, preview: true),
                      child: const Text('Preview'),
                    ),
                  ),
              ],
              SizedBox(
                width: file == null ? double.infinity : null,
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    textStyle: const TextStyle(
                      fontFamily: FinStackType.body,
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                    minimumSize: const Size(48, 48),
                    foregroundColor: file == null
                        ? lightPalette.onSurface
                        : FinStackColors.onSurface,
                    backgroundColor: file == null
                        ? FinStackColors.brandYellow
                        : FinStackColors.surface,
                  ),
                  onPressed: _opening ? null : () => generate(report.kind),
                  child: Text(file == null ? 'Generate' : 'Regenerate'),
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final kind = selected.kind;
    final usesRange = kind == 'family' || kind == 'category';
    final locked = kind == 'tax';
    return WorkspaceScaffold(
      title: 'Reports',
      body: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 19, 24),
        children: [
          FinanceCover(
            label: 'Report type',
            value: selected.title,
            detail: selected.desc,
            color: ledgerBlue,
            icon: Icons.insert_chart_outlined,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 15,
                  vertical: 4,
                ),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<_ReportDef>(
                    isExpanded: true,
                    value: selected,
                    icon: const Icon(Icons.keyboard_arrow_down),
                    selectedItemBuilder: (_) => [
                      for (final _ in _reportKinds)
                        const Align(
                          alignment: Alignment.centerLeft,
                          child: Text('Change report'),
                        ),
                    ],
                    items: [
                      for (final report in _reportKinds)
                        DropdownMenuItem(
                          value: report,
                          child: Text(report.title),
                        ),
                    ],
                    onChanged: (report) {
                      if (report != null) setState(() => selected = report);
                    },
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 14,
              children: [
                if (usesRange)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.date_range_outlined),
                    title: const Text('Reporting period'),
                    subtitle: Text(
                      '${dateLabel(range.start)} – ${dateLabel(range.end)}',
                    ),
                    trailing: const Icon(Icons.edit_outlined),
                    onTap: _chooseRange,
                  )
                else
                  Row(
                    spacing: 12,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      if (kind == 'monthly')
                        Expanded(
                          child: DropdownButtonFormField<int>(
                            initialValue: month,
                            isExpanded: true,
                            decoration: const InputDecoration(
                              labelText: 'Month',
                            ),
                            items: [
                              for (int i = 1; i <= 12; i++)
                                DropdownMenuItem(
                                  value: i,
                                  child: Text(
                                    shortDateLabel(
                                      DateTime(2000, i),
                                    ).split(' ').last,
                                  ),
                                ),
                            ],
                            onChanged: (value) {
                              if (value != null) setState(() => month = value);
                            },
                          ),
                        ),
                      Expanded(
                        child: TextFormField(
                          controller: yearCtrl,
                          decoration: const InputDecoration(
                            labelText: 'Year',
                            hintText: 'YYYY',
                          ),
                          keyboardType: TextInputType.number,
                        ),
                      ),
                    ],
                  ),
                DropdownButtonFormField<String>(
                  key: ValueKey(locked),
                  initialValue: locked ? 'pdf' : format,
                  decoration: InputDecoration(
                    labelText: locked
                        ? 'File format · PDF only'
                        : 'File format',
                  ),
                  items: const [
                    DropdownMenuItem(value: 'pdf', child: Text('PDF')),
                    DropdownMenuItem(value: 'excel', child: Text('EXCEL')),
                  ],
                  onChanged: locked
                      ? null
                      : (value) {
                          if (value != null) setState(() => format = value);
                        },
                ),
                _reportCard(selected),
              ],
            ),
          ),
          if (_files.keys.any((key) => key != kind)) ...[
            const SizedBox(height: 20),
            Text(
              'Other exports',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            for (final report in _reportKinds)
              if (report != selected && _files.containsKey(report.kind))
                ListTile(
                  leading: const Icon(Icons.description_outlined),
                  title: Text(report.title),
                  subtitle: Text(_files[report.kind]!.name),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => setState(() => selected = report),
                ),
          ],
        ],
      ),
    );
  }
}
