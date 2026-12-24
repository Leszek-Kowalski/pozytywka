// Dev helper: open the game in WebKit (Safari's engine) and snapshot it.
// swiftc -O tools/webkit.swift -o /tmp/wk && /tmp/wk URL out.png WIDTH HEIGHT "js1" seconds "js2" seconds ...
import AppKit
import WebKit
final class D: NSObject, WKScriptMessageHandler { func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print("[log]", m.body) } }
let a = CommandLine.arguments, app = NSApplication.shared; app.setActivationPolicy(.accessory)
let cfg = WKWebViewConfiguration(), d = D(); cfg.userContentController.add(d, name: "log"); cfg.mediaTypesRequiringUserActionForPlayback = []
cfg.websiteDataStore = .nonPersistent()
cfg.userContentController.addUserScript(WKUserScript(source: "for (const k of ['error','warn']) { const o = console[k]; console[k] = (...x) => { webkit.messageHandlers.log.postMessage(k + ' ' + x.map(String).join(' ').slice(0, 1200)); o(...x); }; } addEventListener('error', e => webkit.messageHandlers.log.postMessage('onerror ' + e.message + ' ' + e.filename + ':' + e.lineno)); addEventListener('unhandledrejection', e => webkit.messageHandlers.log.postMessage('reject ' + e.reason + ' ' + (e.reason && e.reason.stack)));", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let w = Double(a[3])!, h = Double(a[4])!
let win = NSWindow(contentRect: NSRect(x: 40, y: 40, width: w, height: h), styleMask: [.borderless], backing: .buffered, defer: false)
let v = WKWebView(frame: win.contentView!.bounds, configuration: cfg); win.contentView!.addSubview(v); win.orderBack(nil)
v.load(URLRequest(url: URL(string: a[1])!))
func snap(_ name: String, _ done: @escaping () -> Void) { v.takeSnapshot(with: nil) { i, e in if let i, let t = i.tiffRepresentation, let r = NSBitmapImageRep(data: t) { try? r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: name)) } else { print("snap failed", e as Any) }; done() } }
func step(_ k: Int) { let n = 5 + k * 2; if n + 1 >= a.count { exit(0) }
  v.callAsyncJavaScript(a[n], arguments: [:], in: nil, in: .page) { r in switch r { case .success(let x): print("js\(k):", x as Any); case .failure(let e): print("js\(k) error:", e) } }
  DispatchQueue.main.asyncAfter(deadline: .now() + Double(a[n + 1])!) { snap(a[2].replacingOccurrences(of: ".png", with: "\(k).png")) { step(k + 1) } } }
DispatchQueue.main.asyncAfter(deadline: .now() + 3) { step(0) }
app.run()
