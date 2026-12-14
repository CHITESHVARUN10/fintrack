import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:dio/dio.dart';
import '../core/api_client.dart';
import '../core/format.dart';
import '../core/bank_import.dart';
import '../theme/finstack_theme.dart';
import '../widgets/brutal.dart';
import '../widgets/finance_cover.dart';
import '../widgets/ledger_heading.dart';
import '../widgets/workspace.dart';

class ImportPageWidget extends StatefulWidget {
  const ImportPageWidget({super.key, required this.bankImport});

  final BankImport bankImport;
  @override
  State<ImportPageWidget> createState() => _ImportPageWidgetState();
}

class _ImportPageWidgetState extends State<ImportPageWidget> {
  bool shotBusy = false;
  String? shotResult;
  String? shotError;

  String _describe(Map data) {
    final status = '${data['status'] ?? ''}';
    if (status == 'duplicate_file') {
      return 'DUPLICATE — ${data['message'] ?? 'This file was already imported.'}';
    }
    final parsed = data['parsed'];
    if (status == 'success' && parsed is Map && parsed['amountPaise'] is num) {
      final recipient = parsed['recipient'];
      return [
        'Imported ${inrPaise(parsed['amountPaise'] as num)}',
        if (recipient is Map && recipient['name'] != null)
          '${recipient['name']}',
      ].join(' · ');
    }
    final summary = data['summary'];
    if (summary is Map) {
      return 'Imported — ${summary['created'] ?? 0} created, '
          '${summary['reconciled'] ?? 0} reconciled, '
          '${summary['pendingReview'] ?? 0} pending review.';
    }
    return status.isEmpty
        ? 'Upload complete.'
        : status.replaceAll('_', ' ').toUpperCase();
  }

  Future<void> pickScreenshot() async {
    if (shotBusy) return;
    setState(() {
      shotBusy = true;
      shotError = null;
      shotResult = null;
    });
    try {
      final picker = ImagePicker();
      final x = await picker.pickImage(source: ImageSource.gallery);
      if (x == null) return;
      if (await x.length() > 15 * 1024 * 1024) {
        if (mounted) {
          setState(() => shotError = 'Choose a screenshot up to 15 MB.');
        }
        return;
      }
      final bytes = await x.readAsBytes();
      final fd = FormData.fromMap({
        'file': MultipartFile.fromBytes(bytes, filename: x.name),
      });
      final r = await ApiClient.dio.post('/imports/screenshot', data: fd);
      if (!mounted) return;
      final data = r.data is Map
          ? Map<String, dynamic>.from(r.data as Map)
          : <String, dynamic>{};
      setState(() {
        if (data['status'] == 'failed') {
          shotError = '${data['message'] ?? 'Could not read this screenshot.'}';
        } else {
          shotResult = _describe(data);
        }
      });
    } on DioException catch (e) {
      final detail = e.response?.data is Map
          ? '${(e.response!.data as Map)['error'] ?? ''}'
          : '';
      if (mounted) {
        setState(
          () => shotError = detail.isEmpty
              ? 'Could not extract the screenshot. Check your connection and retry.'
              : detail,
        );
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => shotError =
              'Could not read the screenshot. Check the photo permission and retry.',
        );
      }
    } finally {
      if (mounted) setState(() => shotBusy = false);
    }
  }

  Widget _resultBox(String? result, String? error) {
    if (result == null && error == null) return const SizedBox.shrink();
    final isError = error != null;
    final text = error ?? result ?? '';
    return Container(
      margin: const EdgeInsets.only(top: 10),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: isError
            ? FinStackColors.errorContainer
            : FinStackColors.surfaceContainer,
        border: Border.all(width: 2, color: FinStackColors.onSurface),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: isError
              ? FinStackColors.onErrorContainer
              : FinStackColors.onSurface,
        ),
      ),
    );
  }

  Widget _bankCard(BankImport bank) {
    final progress = switch (bank.stage) {
      BankImportStage.choosing => 'Choosing a statement…',
      BankImportStage.uploading => 'Uploading statement…',
      BankImportStage.processing => 'Processing transactions…',
      BankImportStage.checking => 'Checking import history…',
      BankImportStage.idle => null,
    };
    return BrutalCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            header: true,
            child: const Text(
              'Bank statement',
              style: TextStyle(
                fontFamily: FinStackType.display,
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'CSV or Excel with date, description and amount columns.',
            style: TextStyle(color: FinStackColors.onSurfaceVariant),
          ),
          if (bank.fileName != null) ...[
            const SizedBox(height: 12),
            Text(
              bank.fileName!,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
          ],
          const SizedBox(height: 12),
          if (progress != null) ...[
            Semantics(
              liveRegion: true,
              child: Text(
                progress,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(height: 8),
            const LinearProgressIndicator(),
            if (bank.stage == BankImportStage.processing) ...[
              const SizedBox(height: 8),
              const Text(
                'You can switch tabs while FinStack imports the rows.',
              ),
            ],
          ] else ...[
            if (bank.title != null) ...[
              Semantics(
                liveRegion: true,
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: bank.hasError
                        ? FinStackColors.errorContainer
                        : FinStackColors.surfaceContainer,
                    border: Border.all(
                      color: FinStackColors.onSurface,
                      width: 2,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        bank.title!,
                        style: const TextStyle(fontWeight: FontWeight.w900),
                      ),
                      if (bank.detail != null) ...[
                        const SizedBox(height: 4),
                        Text(bank.detail!),
                      ],
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
            if (bank.canCheck) ...[
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(48, 48),
                ),
                onPressed: bank.checkStatus,
                child: const Text('Check import status'),
              ),
              const SizedBox(height: 8),
            ],
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(48, 48),
                foregroundColor: bank.canCheck
                    ? FinStackColors.onSurface
                    : FinStackColors.inkOn(FinStackColors.accentSurface),
                backgroundColor: bank.canCheck
                    ? FinStackColors.surface
                    : FinStackColors.accentSurface,
              ),
              onPressed: bank.pickFile,
              icon: const Icon(Icons.upload_file),
              label: Text(
                bank.fileName == null
                    ? 'Choose statement'
                    : 'Choose another statement',
                style: const TextStyle(
                  fontFamily: FinStackType.body,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return WorkspaceScaffold(
      title: 'Import',
      body: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 19, 24),
        children: [
          FinanceCover(
            label: 'Import transactions',
            value: 'Add a file',
            detail: 'Up to 15 MB · Duplicate checks included',
            color: ledgerLavender,
            icon: Icons.file_upload_outlined,
            children: [
              FinanceRow(
                label: 'Recent imports',
                icon: Icons.history,
                amount: 'View',
                onTap: () => showModalBottomSheet<void>(
                  context: context,
                  isScrollControlled: true,
                  useSafeArea: true,
                  builder: (_) => const _ImportHistory(),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ListenableBuilder(
            listenable: widget.bankImport,
            builder: (context, _) => _bankCard(widget.bankImport),
          ),
          const SizedBox(height: 12),
          BrutalCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'UPI screenshot',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 4),
                Text(
                  'Gemini reads the amount, date and UPI details from the image.',
                  style: TextStyle(
                    fontSize: 14,
                    color: FinStackColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 8),
                BrutalButton(
                  label: shotBusy ? 'Reading…' : 'Pick Image',
                  icon: Icons.image_outlined,
                  color: FinStackColors.surface,
                  block: true,
                  onPressed: shotBusy ? null : pickScreenshot,
                ),
                _resultBox(shotResult, shotError),
              ],
            ),
          ),
          const SizedBox(height: 12),
          BrutalCard(
            color: FinStackColors.surfaceContainer,
            child: Text(
              'Imports require a family. You can create or join one from Profile.',
              style: TextStyle(fontSize: 11),
            ),
          ),
        ],
      ),
    );
  }
}

class _ImportHistory extends StatefulWidget {
  const _ImportHistory();
  @override
  State<_ImportHistory> createState() => _ImportHistoryState();
}

class _ImportHistoryState extends State<_ImportHistory> {
  late Future<List<Map>> history = _load();
  String source = 'all';

  Future<List<Map>> _load() async {
    final response = await ApiClient.dio.get<Map>('/imports/history');
    return (response.data?['batches'] as List).whereType<Map>().toList();
  }

  @override
  Widget build(BuildContext context) => FractionallySizedBox(
    heightFactor: .85,
    child: SafeArea(
      top: false,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 12, 18, 24),
        children: [
          const WorkspaceSheetTitle('Recent imports'),
          const SizedBox(height: 16),
          SegmentedButton<String>(
            showSelectedIcon: false,
            style: SegmentedButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 4),
            ),
            segments: const [
              ButtonSegment(value: 'all', label: Text('All')),
              ButtonSegment(value: 'BANK_STATEMENT', label: Text('Bank')),
              ButtonSegment(
                value: 'SCREENSHOT',
                label: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text('Screenshots'),
                ),
              ),
            ],
            selected: {source},
            onSelectionChanged: (selection) =>
                setState(() => source = selection.first),
          ),
          const SizedBox(height: 14),
          FutureBuilder<List<Map>>(
            future: history,
            builder: (context, result) {
              if (result.hasError) {
                return Column(
                  children: [
                    const Text('Could not load recent imports.'),
                    OutlinedButton(
                      onPressed: () => setState(() => history = _load()),
                      child: const Text('Retry'),
                    ),
                  ],
                );
              }
              if (!result.hasData) return const LinearProgressIndicator();
              final batches = result.requireData.where(
                (batch) => source == 'all' || batch['source'] == source,
              );
              if (batches.isEmpty) {
                return Text(
                  result.requireData.isEmpty
                      ? 'No imports yet.'
                      : 'No matching imports.',
                );
              }
              return Column(
                spacing: 12,
                children: [for (final batch in batches) _batch(batch)],
              );
            },
          ),
        ],
      ),
    ),
  );

  Widget _batch(Map batch) {
    final bank = batch['source'] == 'BANK_STATEMENT';
    final author = batch['createdBy'];
    final time = DateTime.tryParse('${batch['createdAt']}')?.toLocal();
    return BrutalCard(
      padding: const EdgeInsets.all(12),
      shadow: 3,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 6,
        children: [
          Row(
            spacing: 8,
            children: [
              Icon(bank ? Icons.description_outlined : Icons.image_outlined),
              Expanded(
                child: Text(
                  '${batch['fileName'] ?? (bank ? 'Bank statement' : 'Screenshot')}',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
            ],
          ),
          Text(
            [
              if (time != null) dateLabel(time),
              if (author is Map && author['name'] != null) '${author['name']}',
              '${batch['status'] ?? ''}'.toUpperCase(),
            ].join(' · '),
            style: FinStackType.caption,
          ),
          const Divider(height: 8),
          Text(
            "${batch['total'] ?? 0} rows · ${batch['created'] ?? 0} new · ${batch['deduped'] ?? 0} duplicates",
          ),
          Text(
            "${batch['reconciled'] ?? 0} matched · ${batch['pendingReview'] ?? 0} pending review · ${batch['failed'] ?? 0} failed",
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
}
