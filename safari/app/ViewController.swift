// The app's window: the extension's state in Safari and the way to its settings.

import Cocoa
import SafariServices
import WebKit

class ViewController: NSViewController, WKNavigationDelegate, WKScriptMessageHandler {
    @IBOutlet var webView: WKWebView!

    private var extensionIdentifier: String { Bundle.main.bundleIdentifier! + ".Extension" }

    override func viewDidLoad() {
        super.viewDidLoad()
        preferredContentSize = NSSize(width: 480, height: 380)
        webView.navigationDelegate = self
        webView.configuration.userContentController.add(self, name: "controller")
        webView.loadFileURL(Bundle.main.url(forResource: "Main", withExtension: "html")!, allowingReadAccessTo: Bundle.main.resourceURL!)
        // The reader turns the extension on in Safari and comes back here.
        NotificationCenter.default.addObserver(forName: NSApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.show()
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { show() }

    /// A state Safari does not tell is shown as off: those steps hold either way.
    private func show() {
        SFSafariExtensionManager.getStateOfSafariExtension(withIdentifier: extensionIdentifier) { state, _ in
            let on = state?.isEnabled ?? false
            DispatchQueue.main.async {
                self.webView.callAsyncJavaScript("show(language, text, open)", arguments: [
                    "language": Words.language, "text": Words.say(on ? "on" : "off"), "open": Words.say("open"),
                ], in: nil, in: .page)
            }
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.body as? String == "open-settings" else { return }
        SFSafariApplication.showPreferencesForExtension(withIdentifier: extensionIdentifier) { _ in }
    }
}
