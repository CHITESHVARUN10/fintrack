import 'package:flutter/material.dart';
import '../theme/finstack_theme.dart';

/// The leading total and its supporting rows share a single outlined sheet.
class FinanceCover extends StatelessWidget {
  const FinanceCover({
    super.key,
    required this.label,
    required this.value,
    required this.color,
    required this.icon,
    this.detail,
    this.children = const [],
  });

  final String label;
  final String value;
  final String? detail;
  final Color color;
  final IconData icon;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final ink = FinStackColors.inkOn(color);
    final theme = Theme.of(context).textTheme;
    return Container(
      decoration: brutal(
        shadow: 4,
        border: 2,
      ).copyWith(borderRadius: BorderRadius.circular(12)),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ColoredBox(
              color: color,
              child: CustomPaint(
                painter: const _CoverDots(),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          spacing: 5,
                          children: [
                            Text(
                              label,
                              style: theme.labelLarge?.copyWith(
                                fontWeight: FontWeight.w800,
                                color: ink,
                              ),
                            ),
                            Semantics(
                              header: true,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  value,
                                  style: theme.headlineLarge?.copyWith(
                                    fontSize: 35,
                                    height: 1.08,
                                    letterSpacing: -1.4,
                                    color: ink,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                            ),
                            if (detail != null)
                              Text(
                                detail!,
                                style: theme.bodySmall?.copyWith(
                                  color: ink,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 14),
                      ExcludeSemantics(
                        child: TweenAnimationBuilder<double>(
                          duration: MediaQuery.disableAnimationsOf(context)
                              ? Duration.zero
                              : const Duration(milliseconds: 430),
                          curve: Curves.easeOutBack,
                          tween: Tween(begin: .36, end: -.14),
                          builder: (_, angle, child) =>
                              Transform.rotate(angle: angle, child: child),
                          child: Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: const Color(0xfffffcf0),
                              border: Border.all(color: ink, width: 2),
                              borderRadius: BorderRadius.circular(10),
                              boxShadow: [
                                BoxShadow(
                                  offset: const Offset(3, 3),
                                  color: ink,
                                ),
                              ],
                            ),
                            child: Icon(icon, color: ink, size: 31),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            for (final (index, child) in children.indexed) ...[
              Divider(
                height: index == 0 ? 2 : 1,
                thickness: index == 0 ? 2 : 1,
                color: index == 0
                    ? FinStackColors.border
                    : FinStackColors.outlineVariant,
              ),
              child,
            ],
          ],
        ),
      ),
    );
  }
}

class _CoverDots extends CustomPainter {
  const _CoverDots();

  @override
  void paint(Canvas canvas, Size size) {
    final ink = Paint()..color = const Color(0x39171610);
    for (double x = size.width - 5; x > size.width - 86; x -= 10) {
      for (double y = 6; y < size.height; y += 10) {
        canvas.drawCircle(Offset(x, y), 1, ink);
      }
    }
  }

  @override
  bool shouldRepaint(_CoverDots oldDelegate) => false;
}

class FinanceRow extends StatelessWidget {
  const FinanceRow({
    super.key,
    required this.label,
    required this.amount,
    required this.icon,
    this.detail,
    this.onTap,
  });

  final String label;
  final String amount;
  final IconData icon;
  final String? detail;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: FinStackColors.surface,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 13),
          child: Row(
            children: [
              Icon(icon, size: 19),
              const SizedBox(width: 10),
              Expanded(
                flex: 6,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (detail != null)
                      Text(
                        detail!,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Flexible(
                flex: 5,
                fit: FlexFit.tight,
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerRight,
                  child: Text(
                    amount,
                    style: FinStackType.amount.copyWith(fontSize: 16),
                  ),
                ),
              ),
              if (onTap != null) ...[
                const SizedBox(width: 4),
                const Icon(Icons.chevron_right, size: 18),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class FinanceInitials extends StatelessWidget {
  const FinanceInitials({super.key, required this.name});

  final String name;

  @override
  Widget build(BuildContext context) {
    const fills = [
      Color(0xffffb994),
      Color(0xffc9b8ff),
      Color(0xffa8e2ca),
      Color(0xffffe36c),
    ];
    final words = name
        .trim()
        .split(RegExp(r'\s+'))
        .where((word) => word.isNotEmpty);
    final letters = words
        .take(2)
        .map((word) => word.characters.first)
        .join()
        .toUpperCase();
    return ExcludeSemantics(
      child: Container(
        width: 40,
        height: 40,
        alignment: Alignment.center,
        decoration: brutal(
          color:
              fills[name.runes.fold<int>(0, (sum, code) => sum + code) %
                  fills.length],
          border: 2,
          shadow: 2,
        ).copyWith(borderRadius: BorderRadius.circular(9)),
        child: FittedBox(
          child: Text(
            letters,
            style: TextStyle(
              color: lightPalette.onSurface,
              fontWeight: FontWeight.w900,
              fontSize: 16,
            ),
          ),
        ),
      ),
    );
  }
}
