import 'package:flutter/material.dart';

import '../theme/finstack_theme.dart';

Future<bool> confirmAction(
  BuildContext context, {
  required String title,
  required String message,
  required String action,
}) async {
  return await showDialog<bool>(
        context: context,
        barrierColor: FinStackColors.scrim,
        builder: (dialogContext) {
          void close(bool result) {
            if (ModalRoute.of(dialogContext)?.isCurrent == true) {
              Navigator.of(dialogContext).pop(result);
            }
          }

          return AlertDialog(
            backgroundColor: FinStackColors.surfaceContainer,
            titlePadding: EdgeInsets.zero,
            title: Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
              decoration: BoxDecoration(
                color: FinStackColors.surfaceHigh,
                border: Border(
                  bottom: BorderSide(color: FinStackColors.border, width: 1.5),
                ),
              ),
              child: Text(title),
            ),
            content: Text(message),
            actions: [
              OutlinedButton(
                onPressed: () => close(false),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: () => close(true),
                style: FilledButton.styleFrom(
                  shape: const RoundedRectangleBorder(),
                  backgroundColor: FinStackColors.onErrorContainer,
                  foregroundColor: FinStackColors.inkOn(
                    FinStackColors.onErrorContainer,
                  ),
                ),
                child: Text(action),
              ),
            ],
          );
        },
      ) ??
      false;
}
