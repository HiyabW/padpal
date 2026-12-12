import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
    }

    func applicationWillTerminate(_ application: UIApplication) {
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // SPM capacitor-swift-pm 8.0.x does not expose the App-plugin delegate overload;
        // handle universal links the same way ApplicationDelegateProxy does in @capacitor/ios.
        if userActivity.activityType != NSUserActivityTypeBrowsingWeb || userActivity.webpageURL == nil {
            return false
        }
        NotificationCenter.default.post(
            name: .capacitorOpenUniversalLink,
            object: ["url": userActivity.webpageURL as Any]
        )
        if let url = userActivity.webpageURL {
            deliverUniversalLink(url)
        }
        return true
    }

    /// Hands the link to the web layer once it has registered `window.__padpalOpenUrl`
    /// (retries so cold launches work while the web view is still loading).
    private func deliverUniversalLink(_ url: URL, attempt: Int = 0) {
        guard attempt < 60,
              let data = try? JSONSerialization.data(withJSONObject: [url.absoluteString]),
              let args = String(data: data, encoding: .utf8) else { return }
        let retry = { [weak self] in
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                self?.deliverUniversalLink(url, attempt: attempt + 1)
            }
        }
        guard let webView = (window?.rootViewController as? CAPBridgeViewController)?.webView else {
            retry()
            return
        }
        let js = "typeof window.__padpalOpenUrl === 'function' && window.__padpalOpenUrl(\(args)[0]) === true"
        webView.evaluateJavaScript(js) { result, _ in
            if (result as? Bool) != true {
                retry()
            }
        }
    }

}
