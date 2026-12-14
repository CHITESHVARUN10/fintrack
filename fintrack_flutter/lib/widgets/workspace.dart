import 'package:flutter/material.dart';

import '../theme/finstack_theme.dart';
import 'brutal.dart';
import 'finance_cover.dart';
import 'ledger_heading.dart';

class WorkspaceScaffold extends StatelessWidget {
  const WorkspaceScaffold({
    super.key,
    required this.title,
    required this.body,
    this.action,
  });

  final String title;
  final Widget body;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      automaticallyImplyLeading: false,
      leadingWidth: 54,
      leading: Navigator.canPop(context)
          ? Center(
              child: BrutalIconButton(
                icon: Icons.arrow_back,
                tooltip: 'Back',
                color: FinStackColors.surface,
                size: 34,
                onPressed: () => Navigator.maybePop(context),
              ),
            )
          : null,
      title: Text(title.toUpperCase()),
      actions: [
        if (action != null)
          Padding(padding: const EdgeInsets.only(right: 14), child: action!),
      ],
    ),
    body: BrutalGrid(
      child: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 800),
          child: body,
        ),
      ),
    ),
  );
}

class WorkspaceIntro extends StatelessWidget {
  const WorkspaceIntro(
    this.title,
    this.description, {
    super.key,
    required this.icon,
    required this.color,
  });
  final String title;
  final String description;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) =>
      LedgerHeading(title: title, color: color, icon: icon, note: description);
}

class WorkspaceTotal extends StatelessWidget {
  const WorkspaceTotal({super.key, required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => BrutalCard(
    color: receiptPaper,
    shadow: 2,
    padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
    child: Row(
      children: [
        Expanded(
          child: Text(
            label.toUpperCase(),
            style: FinStackType.caption.copyWith(color: lightPalette.onSurface),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: FinStackType.amount.copyWith(color: lightPalette.onSurface),
          ),
        ),
      ],
    ),
  );
}

class WorkspaceItemActions extends StatelessWidget {
  const WorkspaceItemActions({
    super.key,
    required this.onEdit,
    required this.onRemove,
    this.removeLabel = 'Delete',
  });

  final VoidCallback onEdit;
  final VoidCallback onRemove;
  final String removeLabel;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    children: [
      BrutalIconButton(
        icon: Icons.edit_outlined,
        tooltip: 'Edit',
        color: FinStackColors.surface,
        size: 34,
        onPressed: onEdit,
      ),
      const SizedBox(width: 6),
      BrutalIconButton(
        icon: Icons.delete_outline,
        tooltip: removeLabel,
        color: FinStackColors.errorContainer,
        size: 34,
        onPressed: onRemove,
      ),
    ],
  );
}

class WorkspaceScheduledCard extends StatelessWidget {
  const WorkspaceScheduledCard({
    super.key,
    required this.title,
    required this.category,
    required this.amount,
    required this.detail,
    required this.onEdit,
    required this.onDelete,
    this.footer,
  });

  final String title;
  final String category;
  final String amount;
  final String detail;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final Widget? footer;

  @override
  Widget build(BuildContext context) => BrutalCard(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            FinanceInitials(name: title),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: Theme.of(context).textTheme.titleMedium),
                  const SizedBox(height: 5),
                  BrutalTag(label: category, color: FinStackColors.surface),
                ],
              ),
            ),
            WorkspaceItemActions(onEdit: onEdit, onRemove: onDelete),
          ],
        ),
        Divider(color: FinStackColors.outlineVariant, thickness: 1),
        Text(amount, style: FinStackType.amount.copyWith(fontSize: 21)),
        const SizedBox(height: 3),
        Text(detail, style: Theme.of(context).textTheme.bodySmall),
        if (footer != null) ...[const SizedBox(height: 8), footer!],
      ],
    ),
  );
}

class WorkspaceSheetTitle extends StatelessWidget {
  const WorkspaceSheetTitle(this.title, {super.key, this.closeLabel = 'Close'});
  final String closeLabel;

  final String title;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.fromLTRB(12, 5, 4, 5),
    decoration: brutal(color: ledgerLavender, border: 2, shadow: 0),
    child: Row(
      children: [
        Expanded(
          child: Semantics(
            header: true,
            child: Text(
              title,
              style: Theme.of(
                context,
              ).textTheme.titleLarge?.copyWith(color: lightPalette.onSurface),
            ),
          ),
        ),
        IconButton(
          icon: Icon(Icons.close, color: lightPalette.onSurface),
          tooltip: closeLabel,
          onPressed: () => Navigator.maybePop(context),
        ),
      ],
    ),
  );
}
