import SwiftUI
import WebKit
import UIKit

/// Hosts the game. Everything (HTML, three.js, fonts) is bundled in the app,
/// so the game runs fully offline and never loads anything from the internet.
struct GameView: UIViewRepresentable {

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(context.coordinator, name: "haptic")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.suppressesIncrementalRendering = true

        let web = WKWebView(frame: .zero, configuration: config)
        let bg = UIColor(red: 0.024, green: 0.071, blue: 0.110, alpha: 1)
        web.isOpaque = false
        web.backgroundColor = bg
        web.scrollView.backgroundColor = bg
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        web.navigationDelegate = context.coordinator
        context.coordinator.webView = web

        loadGame(into: web)
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    static func gameURL() -> URL? {
        Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Web")
    }

    private func loadGame(into web: WKWebView) {
        guard let url = GameView.gameURL() else { return }
        web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        weak var webView: WKWebView?
        private let light = UIImpactFeedbackGenerator(style: .light)
        private let heavy = UIImpactFeedbackGenerator(style: .heavy)
        private let notify = UINotificationFeedbackGenerator()

        // Native haptics, triggered by game events (new gene, deaths, antibiotic doses, promotions).
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "haptic", let kind = message.body as? String else { return }
            switch kind {
            case "success": notify.notificationOccurred(.success)
            case "warning": notify.notificationOccurred(.warning)
            case "heavy":   heavy.impactOccurred()
            case "rank":    // a promotion: one firm thump, then the success pattern
                heavy.impactOccurred()
                Task { @MainActor in
                    try? await Task.sleep(nanoseconds: 180_000_000)
                    self.notify.notificationOccurred(.success)
                }
            default:        light.impactOccurred()
            }
        }

        // Keep the player inside the bundled game: no outside links (important for a kids' app).
        func webView(_ webView: WKWebView,
                     decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = navigationAction.request.url else { return .cancel }
            let allowed = url.isFileURL || ["about", "data", "blob"].contains(url.scheme ?? "")
            return allowed ? .allow : .cancel
        }

        // If iOS reclaims the web content process in the background, reload the game.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            if let url = GameView.gameURL() {
                webView.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
            }
        }
    }
}
