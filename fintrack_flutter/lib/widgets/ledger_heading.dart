import 'package:flutter/material.dart';

import '../theme/finstack_theme.dart';
import 'brutal.dart';

const ledgerLavender = Color(0xffc4b2fb);
const reportGreen = Color(0xffacd9bb);
const receiptPaper = Color(0xfffff2a6);

const ledgerBlue = Color(0xffb5d9ed);
const ledgerPeach = Color(0xfff4c6a7);

/// A ledger cover with a ruled strip for dates, context, or account details.
class LedgerHeading extends StatelessWidget {
  const LedgerHeading({
    super.key,
    required this.title,
    required this.color,
    required this.icon,
    this.period,
    this.note,
    this.footer,
  });

  final String title;
  final Color color;
  final IconData icon;
  final String? period;
  final String? note;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final ink = FinStackColors.inkOn(color);
    return BrutalCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ColoredBox(
            color: color,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 18, 16, 16),
              child: Row(
                children: [
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text(
                        title,
                        style: Theme.of(context).textTheme.headlineLarge
                            ?.copyWith(
                              height: 1.04,
                              letterSpacing: -1.2,
                              color: ink,
                            ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Transform.rotate(
                    angle: .075,
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        border: Border.all(color: ink, width: 2),
                      ),
                      child: Icon(icon, size: 24, color: ink),
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (period != null || note != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(color: FinStackColors.border, width: 2),
                ),
              ),
              child: Wrap(
                spacing: 12,
                runSpacing: 4,
                alignment: WrapAlignment.spaceBetween,
                children: [
                  if (period != null)
                    Text(
                      period!,
                      style: FinStackType.caption.copyWith(
                        fontSize: 12,
                        color: FinStackColors.onSurface,
                      ),
                    ),
                  if (note != null)
                    Text(note!, style: Theme.of(context).textTheme.bodySmall),
                ],
              ),
            ),
          ?footer,
        ],
      ),
    );
  }
}

class ReceiptEdge extends CustomClipper<Path> {
  const ReceiptEdge();

  @override
  Path getClip(Size size) {
    final teeth = (size.width / 12).ceil().clamp(1, 200);
    final step = size.width / teeth;
    final path = Path()
      ..lineTo(size.width, 0)
      ..lineTo(size.width, size.height - 5);
    for (var i = teeth; i > 0; i--) {
      path
        ..lineTo((i - .5) * step, size.height)
        ..lineTo((i - 1) * step, size.height - 5);
    }
    return path..close();
  }

  @override
  bool shouldReclip(ReceiptEdge oldClipper) => false;
}
