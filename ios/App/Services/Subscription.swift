import StoreKit
import SwiftUI
import UIKit

/// The app's subscription: a year or a month, with the App Store's free
/// trial before either, and nothing without one. While there is none the
/// player lies under Apple's own subscription view, which says the price,
/// the trial and the terms in the viewer's language and currency, buys and
/// restores; this app adds what it is that is bought. The extension for the
/// browsers is free and has none of this.
///
/// StoreKit keeps the answer on the device, signed, so a start without a
/// connection finds it, and a payment that is being tried again counts as
/// paid for as long as App Store Connect's grace period says.
@MainActor
final class Subscription {
    static let shared = Subscription()

    /// The products as App Store Connect has them. An identifier can never
    /// be used again there, nor be changed: do not rename them.
    nonisolated static let year = "io.github.bigtimesam.kepulitv.year"
    nonisolated static let month = "io.github.bigtimesam.kepulitv.month"
    /// The year first: it is the one the view has chosen when it opens.
    nonisolated static let products = [year, month]

    private(set) var active: Bool?
    private var changed: ((Bool) -> Void)?
    private var listening: Task<Void, Never>?
    private var next: Task<Void, Never>?

    /// Says whether the app is open, now and at every change. Until StoreKit
    /// has answered nothing is said: a subscriber would see the view flash.
    func watch(_ changed: @escaping (Bool) -> Void) {
        self.changed = changed
        // A scene that was let go and made again has a new controller, which
        // knows nothing of what was said to the one before.
        if let active { changed(active) }
        listening?.cancel()
        #if DEBUG
        // The scenarios have no App Store behind them: open unless
        // KEPULI_SUBSCRIPTION asks for the lock (locked) or for StoreKit (store).
        let asked = ProcessInfo.processInfo.environment["KEPULI_SUBSCRIPTION"]
        if asked != "store" { set(asked != "locked"); return }
        #endif
        // A purchase made in the view, on another device or approved by a
        // parent, a renewal and a refund all arrive here.
        listening = Task { [weak self] in
            for await update in Transaction.updates {
                if case .verified(let transaction) = update { await transaction.finish() }
                await self?.refresh()
            }
        }
        Task { await refresh() }
    }

    /// Asked again whenever the app comes to the front, and when the period
    /// paid for ends: StoreKit tells of a renewal, not of the lack of one.
    func refresh() async {
        #if DEBUG
        if ProcessInfo.processInfo.environment["KEPULI_SUBSCRIPTION"] != "store" { return }
        #endif
        let (open, end) = await Self.entitlement()
        set(open)
        next?.cancel()
        guard open, let end else { return }
        next = Task { [weak self] in
            try? await Task.sleep(for: .seconds(max(60, end.timeIntervalSinceNow + 5)))
            if !Task.isCancelled { await self?.refresh() }
        }
    }

    /// Whether one of the products is paid for, and until when.
    nonisolated static func entitlement() async -> (open: Bool, end: Date?) {
        var open = false, end: Date?
        for await entitlement in Transaction.currentEntitlements {
            guard case .verified(let transaction) = entitlement, products.contains(transaction.productID), transaction.revocationDate == nil else { continue }
            open = true
            end = max(end ?? .distantPast, transaction.expirationDate ?? .distantFuture)
        }
        return (open, end)
    }

    private func set(_ open: Bool) {
        guard open != active else { return }
        active = open
        debugLog("subscription \(open ? "open" : "locked")")
        changed?(open)
    }
}

/// What lies over the player without a subscription.
struct SubscriptionView: View {
    // Apple's standard licence agreement is the app's (store/appstore.txt).
    private static let terms = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/")!
    private static let privacy = URL(string: "https://kepuli.tv/privacy/")!

    /// nil while the App Store is asked, empty when it gave nothing.
    @State private var found: [Product]?
    /// A new number asks again.
    @State private var tries = 0

    var body: some View {
        Group {
            if let found, !found.isEmpty { offer(found) } else { waiting }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(PlayerViewController.ground))
        .tint(Color(red: 0x7c / 255, green: 0x5c / 255, blue: 1))
        .task(id: tries) {
            found = nil
            let answer = (try? await Product.products(for: Subscription.products)) ?? []
            // In the app's own order, the year first; the App Store's is its own.
            found = Subscription.products.compactMap { id in answer.first { $0.id == id } }
        }
    }

    private func offer(_ products: [Product]) -> some View {
        SubscriptionStoreView(subscriptions: products) { about.padding() }
            .subscriptionStoreButtonLabel(.multiline)
            .subscriptionStorePolicyDestination(url: Self.terms, for: .termsOfService)
            .subscriptionStorePolicyDestination(url: Self.privacy, for: .privacyPolicy)
            .storeButton(.visible, for: .restorePurchases, .policies)
            .storeButton(.hidden, for: .cancellation)
    }

    /// Apple's view says "Subscription Unavailable" without a connection and
    /// offers no way on: the viewer had to end the app and start it again.
    private var waiting: some View {
        ScrollView {
            VStack(spacing: 24) {
                about
                if found == nil {
                    ProgressView()
                } else {
                    Text(NSLocalizedString("offerFailed", comment: "")).fixedSize(horizontal: false, vertical: true)
                    Button(NSLocalizedString("retry", comment: "")) {
                        tries += 1
                        Task { await Subscription.shared.refresh() }
                    }
                    .buttonStyle(.borderedProminent)
                }
            }
            .multilineTextAlignment(.center)
            .padding()
        }
        .defaultScrollAnchor(.center)
    }

    private var about: some View {
        VStack(spacing: 14) {
            if let icon = Bundle.main.resourceURL.flatMap({ UIImage(contentsOfFile: $0.appendingPathComponent("extension/icons/icon128.png").path) }) {
                Image(uiImage: icon).resizable().frame(width: 96, height: 96).accessibilityHidden(true)
            }
            Text(verbatim: "Kepuli-TV").font(.largeTitle.bold())
            // Apple's view gives its header one line a text unless the height is the text's own.
            Text(NSLocalizedString("offer", comment: "")).font(.body).fixedSize(horizontal: false, vertical: true)
            // Said before anything is paid: the app brings no channels.
            Text(NSLocalizedString("offerNote", comment: "")).font(.footnote).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: 520)
    }
}
