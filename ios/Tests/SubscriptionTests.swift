import StoreKit
import StoreKitTest
import XCTest
@testable import KepuliTV

/// What opens the app, against StoreKit's own test shop
/// (Subscription.storekit, the products as App Store Connect is to have
/// them): no scenario can buy anything.
final class SubscriptionTests: XCTestCase {
    private var shop: SKTestSession!

    override func setUp() async throws {
        // The simulator of iOS 26.5 gives the test shop no products and
        // refuses each purchase with "notEntitled" (measured; Apple's
        // forums, thread 826364). 26.0 runs them:
        // KEPULI_IOS_DEVICE=kepuli-ios-iphone-26-0 node ios/build.mjs --test
        let system = ProcessInfo.processInfo.operatingSystemVersion
        try XCTSkipIf(system.majorVersion == 26 && system.minorVersion == 5, "StoreKit's test shop does not work in the iOS 26.5 simulator")
        shop = try SKTestSession(configurationFileNamed: "Subscription")
        shop.resetToDefaultState()
        shop.clearTransactions()
        shop.disableDialogs = true
    }

    override func tearDown() { shop?.clearTransactions() }

    /// StoreKit's word of a change comes a moment after it.
    private func becomes(_ open: Bool) async throws -> Bool {
        for _ in 0..<40 {
            if await Subscription.entitlement().open == open { return true }
            try await Task.sleep(for: .milliseconds(250))
        }
        return false
    }

    func testNothingBoughtIsLocked() async throws {
        let locked = try await becomes(false)
        XCTAssertTrue(locked)
    }

    func testBothProductsBeginWithAFreeWeek() async throws {
        let products = try await Product.products(for: Subscription.products)
        XCTAssertEqual(Set(products.map(\.id)), Set(Subscription.products))
        for product in products {
            let offer = try XCTUnwrap(product.subscription?.introductoryOffer)
            XCTAssertEqual(offer.paymentMode, .freeTrial)
            XCTAssertEqual(offer.period.value * (offer.period.unit == .week ? 7 : 1), 7)
        }
        // One group: a viewer has the one or the other, and one trial.
        XCTAssertEqual(Set(products.compactMap { $0.subscription?.subscriptionGroupID }).count, 1)
    }

    func testEitherOpensTheAppAndItsEndLocksIt() async throws {
        for product in Subscription.products {
            _ = try await shop.buyProduct(identifier: product)
            let opened = try await becomes(true)
            XCTAssertTrue(opened, product)
            try shop.expireSubscription(productIdentifier: product)
            let locked = try await becomes(false)
            XCTAssertTrue(locked, product)
        }
    }

    func testARefundLocksTheApp() async throws {
        let bought = try await shop.buyProduct(identifier: Subscription.year)
        let opened = try await becomes(true)
        XCTAssertTrue(opened)
        try shop.refundTransaction(identifier: UInt(bought.id))
        let locked = try await becomes(false)
        XCTAssertTrue(locked)
    }
}
