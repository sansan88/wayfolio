import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AppBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class AppBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let webView else { return }

        // Sand wie der Startbildschirm, im Dunkelmodus schwarz wie die App (capacitor.config.ts kennt nur eine Farbe)
        let sand = webView.backgroundColor ?? .systemBackground
        let background = UIColor { $0.userInterfaceStyle == .dark ? .black : sand }
        webView.backgroundColor = background
        webView.scrollView.backgroundColor = background

        // Ab iOS 26 legt das System einen Verlauf in der Hintergrundfarbe unter die Statusleiste.
        // Die Kopfzeilen von Ionic füllen diesen Bereich selbst, darum ausblenden.
        if #available(iOS 26.0, *) {
            webView.scrollView.topEdgeEffect.isHidden = true
            webView.scrollView.bottomEdgeEffect.isHidden = true
        }
    }
}
