import UIKit
import XCTest
@testable import KepuliTV

/// The subtitles the app's player draws itself, in the look chosen in the
/// page's Settings: before player.look they were white on a dark box at
/// the app's own size, whatever the viewer had chosen.
final class PlayerLookTests: XCTestCase {
    private func view(style: String, size: Double = 0.05, lift: Double = 0.1) -> NativePlayerView {
        let view = NativePlayerView(frame: CGRect(x: 0, y: 0, width: 800, height: 400))
        view.setLook(style: style, size: size, lift: lift)
        view.setCaption("Hyvää iltaa")
        // Twice: the line's height is a share of the picture's, known in the first pass.
        view.layoutIfNeeded()
        view.setNeedsLayout()
        view.layoutIfNeeded()
        return view
    }

    private func marks(_ view: NativePlayerView) -> [NSAttributedString.Key: Any] {
        view.captionShown.attributedText?.attributes(at: 0, effectiveRange: nil) ?? [:]
    }

    func testTheSizeIsAShareOfThePicturesHeight() {
        let caption = view(style: "shadow", size: 0.05).captionShown
        XCTAssertEqual(caption.font.pointSize, 20, accuracy: 0.5)
        XCTAssertEqual(caption.text, "Hyvää iltaa")
        XCTAssertFalse(caption.isHidden)
    }

    func testYellowIsYellowLettersWithABlackLineAndNoBox() throws {
        let shown = view(style: "yellow")
        let colour = try XCTUnwrap(marks(shown)[.foregroundColor] as? UIColor)
        var red: CGFloat = 0, green: CGFloat = 0, blue: CGFloat = 0, alpha: CGFloat = 0
        colour.getRed(&red, green: &green, blue: &blue, alpha: &alpha)
        XCTAssertGreaterThan(red, 0.9)
        XCTAssertLessThan(blue, 0.5)
        XCTAssertEqual(marks(shown)[.strokeColor] as? UIColor, UIColor.black)
        XCTAssertEqual(shown.captionShown.backgroundColor, UIColor.clear)
    }

    func testTheBoxAndTheContrastHaveAGroundAndTheShadowHasNone() {
        var alpha: CGFloat = 0
        view(style: "box").captionShown.backgroundColor?.getWhite(nil, alpha: &alpha)
        XCTAssertEqual(alpha, 0.62, accuracy: 0.01)
        XCTAssertEqual(view(style: "contrast").captionShown.backgroundColor, UIColor.black)
        let shadow = view(style: "shadow")
        XCTAssertEqual(shadow.captionShown.backgroundColor, UIColor.clear)
        XCTAssertNotNil(marks(shadow)[.shadow])
        XCTAssertNil(marks(shadow)[.strokeColor])
    }

    func testTheLineIsLiftedByAShareOfThePicturesHeight() {
        // 400 points high: 0.3 is 120 from the foot, above the bar; 0.02 would
        // be under the bar, which shows in a new view, so the line stays clear of it.
        let high = view(style: "shadow", lift: 0.3).captionShown
        XCTAssertEqual(high.frame.maxY, 280, accuracy: 1)
        let low = view(style: "shadow", lift: 0.02).captionShown
        XCTAssertGreaterThan(low.frame.maxY, high.frame.maxY + 20)
        XCTAssertLessThan(low.frame.maxY, 392)
    }

    func testWithoutAWordFromThePageTheLineIsAsItWas() {
        let view = NativePlayerView(frame: CGRect(x: 0, y: 0, width: 800, height: 400))
        view.setCaption("Hyvää iltaa")
        view.layoutIfNeeded()
        XCTAssertEqual(view.captionShown.text, "Hyvää iltaa")
        XCTAssertEqual(view.captionShown.textColor, UIColor.white)
    }
}
