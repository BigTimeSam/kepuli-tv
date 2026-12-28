// The Mac app Safari takes the extension from. Its one window says whether
// the extension is on and how to open the player (ViewController.swift).

import Cocoa

/// The window's words in the reader's language: safari/build.mjs writes them
/// into Info.plist from js/i18n.js and js/locales/, by language.
enum Words {
    static let all = Bundle.main.object(forInfoDictionaryKey: "KepuliWords") as? [String: [String: String]] ?? [:]
    static let language = Bundle.main.preferredLocalizations.first { all[$0] != nil } ?? "en"
    static func say(_ name: String) -> String { all[language]?[name] ?? all["en"]?[name] ?? "" }
}

@main
class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationDidFinishLaunching(_ notification: Notification) {
        // The storyboard's menu is in English alone, with a Help that has no
        // help behind it. All this window needs is a way out.
        let menu = NSMenu()
        let item = menu.addItem(withTitle: "Kepuli-TV", action: nil, keyEquivalent: "")
        let own = NSMenu(title: "Kepuli-TV")
        own.addItem(withTitle: Words.say("quit"), action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        item.submenu = own
        NSApp.mainMenu = menu
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}
