import WidgetKit
import SwiftUI

private let appGroup = "group.com.example.fintrackFlutter"

struct LedgerSnapshot: Decodable {
    let period: String
    let month: String
    let income: String
    let spent: String
    let net: String
}

struct FinStackEntry: TimelineEntry {
    let date: Date
    let ledger: LedgerSnapshot?

    static let placeholder = FinStackEntry(date: Date(), ledger: LedgerSnapshot(
        period: "", month: "Nov 2026", income: "₹28,800", spent: "₹19,450", net: "₹9,350"
    ))
}

struct FinStackProvider: TimelineProvider {
    private var ledgerCalendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Asia/Kolkata")!
        return calendar
    }

    func placeholder(in context: Context) -> FinStackEntry { .placeholder }

    func getSnapshot(in context: Context, completion: @escaping (FinStackEntry) -> Void) {
        completion(context.isPreview ? .placeholder : read(at: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<FinStackEntry>) -> Void) {
        let now = Date()
        let entry = read(at: now)
        let nextMonth = ledgerCalendar.dateInterval(of: .month, for: now)?.end
        let entries = nextMonth.map { [entry, FinStackEntry(date: $0, ledger: nil)] } ?? [entry]
        completion(Timeline(entries: entries, policy: .atEnd))
    }

    private func read(at date: Date) -> FinStackEntry {
        let defaults = UserDefaults(suiteName: appGroup)
        let period = ledgerCalendar.dateComponents([.year, .month], from: date)
        guard let snapshot = defaults?.string(forKey: "finstack_snapshot"),
              let ledger = try? JSONDecoder().decode(LedgerSnapshot.self, from: Data(snapshot.utf8)),
              ledger.period == String(format: "%04d-%02d", period.year ?? 0, period.month ?? 0)
        else { return FinStackEntry(date: date, ledger: nil) }
        return FinStackEntry(date: date, ledger: ledger)
    }
}

struct FinStackWidgetView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var colorScheme
    let entry: FinStackEntry

    private var dark: Bool { colorScheme == .dark }
    private var paper: Color { dark ? Color(red: 0.110, green: 0.122, blue: 0.098) : Color(red: 0.980, green: 0.961, blue: 0.902) }
    private var ink: Color { dark ? Color(red: 0.933, green: 0.941, blue: 0.898) : markInk }
    private var muted: Color { dark ? Color(red: 0.725, green: 0.749, blue: 0.678) : Color(red: 0.361, green: 0.349, blue: 0.310) }
    private let markInk = Color(red: 0.067, green: 0.067, blue: 0.055)
    private let yellow = Color(red: 1, green: 0.898, blue: 0)

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 6) {
                Text("F")
                    .font(.system(size: 14, weight: .black))
                    .foregroundStyle(markInk)
                    .frame(width: 22, height: 22)
                    .background(yellow)
                    .accessibilityHidden(true)
                Text("FinStack")
                    .font(.system(size: 13, weight: .bold))
                    .foregroundStyle(ink)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
                if family == .systemMedium, let ledger = entry.ledger {
                    Spacer()
                    Text(ledger.month)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(muted)
                }
            }

            if let ledger = entry.ledger {
                Spacer(minLength: 0)
                if family == .systemMedium {
                    HStack(spacing: 15) {
                        net(ledger)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        Rectangle().fill(ink.opacity(0.24)).frame(width: 1)
                        VStack(alignment: .leading, spacing: 8) {
                            metric("Received", ledger.income)
                            metric("Spent", ledger.spent)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }
                } else {
                    net(ledger)
                }
                Spacer(minLength: 0)
                if family == .systemSmall {
                    Text(ledger.month)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(muted)
                }
            } else {
                Spacer(minLength: 0)
                Text("Monthly ledger")
                    .font(.system(size: family == .systemMedium ? 22 : 17, weight: .bold))
                    .foregroundStyle(ink)
                Text("Open FinStack to refresh")
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(muted)
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .padding(14)
        .containerBackground(for: .widget) { paper }
    }

    private func net(_ ledger: LedgerSnapshot) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Net this month")
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(muted)
            Text(ledger.net)
                .font(.system(size: family == .systemSmall ? 29 : 32, weight: .heavy, design: .monospaced))
                .foregroundStyle(ink)
                .lineLimit(1)
                .minimumScaleFactor(0.55)
                .privacySensitive()
            Rectangle().fill(yellow).frame(width: 22, height: 3)
                .widgetAccentable()
                .accessibilityHidden(true)
        }
        .accessibilityElement(children: .combine)
    }

    private func metric(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.system(size: 11, weight: .semibold)).foregroundStyle(muted)
            Text(value)
                .font(.system(size: 16, weight: .bold, design: .monospaced))
                .foregroundStyle(ink)
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .privacySensitive()
        }
        .accessibilityElement(children: .combine)
    }
}

@main
struct FinStackWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "FinStackWidget", provider: FinStackProvider()) { entry in
            FinStackWidgetView(entry: entry)
        }
        .configurationDisplayName("FinStack ledger")
        .description("This month’s net cash flow, with income and spending on the medium widget.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}
