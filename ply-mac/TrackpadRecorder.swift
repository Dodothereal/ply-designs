// Ply Trackpad Recorder. Run with "swift TrackpadRecorder.swift" on a Mac.
// Only the capture view receives indirect touches. No global input monitor,
// accessibility permission, network access or automatic writes are used.
import AppKit
import UniformTypeIdentifiers

struct Gesture: Codable {
    let k: String
    let t: Int64
    let d: Int
    let p: [[Double]]
}

struct Recording: Codable {
    let format: String
    let origin: String
    let events: [Gesture]
    init(_ events: [Gesture]) {
        self.format = "ply-trackpad/1"
        self.origin = "mac"
        self.events = events
    }
}

// AppKit reports physical positions with a lower-left origin. Both the
// drawing and JSON use the top-left origin of the browser's glass surface.
struct Contact {
    let x, y: Double
    init(_ x: Double, _ y: Double) {
        self.x = min(1, max(0, x))
        self.y = min(1, max(0, 1 - y))
    }
    var pair: [Double] { [x, y].map { ($0 * 100000).rounded() / 100000 } }
    func distance(_ other: Contact) -> Double {
        hypot(160 * (x - other.x), 114.9 * (y - other.y))
    }
}

struct TouchSequence {
    private(set) var path = [Contact]()
    private var fingers = 0
    private var start: TimeInterval = 0
    private var startDate: Int64 = 0
    private var didClick = false
    private var lifted: (Contact, TimeInterval)?
    private var center: Contact?
    var running = false {
        didSet { if !running { reset() } }
    }
    mutating func reset() {
        path.removeAll(keepingCapacity: true)
        fingers = 0
        center = nil
        didClick = false
        lifted = nil
    }
    // Changing contact count must never invent a swipe. Take the centroid
    // of the largest simultaneous group and ignore its trailing finger.
    mutating func sample(_ touches: [CGPoint], at now: TimeInterval, date: Int64) -> Gesture? {
        guard running else { return nil }
        if touches.isEmpty {
            let clickPoint = center
            let gesture = finish(at: now)
            if let point = clickPoint, !didClick, gesture == nil { lifted = (point, now) } else { lifted = nil }
            center = nil
            fingers = 0
            path.removeAll(keepingCapacity: true)
            didClick = false
            return gesture
        }
        let count = Double(touches.count)
        let point = Contact(
            touches.reduce(0) { $0 + $1.x } / count,
            touches.reduce(0) { $0 + $1.y } / count)
        lifted = nil
        guard touches.count >= fingers else { return nil }
        center = point
        if touches.count > fingers {
            fingers = touches.count
            start = now
            startDate = date
            path = [point]
        } else if let last = path.last, last.distance(point) >= 0.22 {
            if path.count == 384 { path = stride(from: 0, to: path.count, by: 2).map { path[$0] } }
            path.append(point)
        }
        return nil
    }
    mutating func click(secondary: Bool, at now: TimeInterval, date: Int64) -> Gesture? {
        guard running else { return nil }
        // Tap-to-click may arrive immediately after the final touch ended.
        // Never substitute a mouse cursor location for physical coordinates.
        var position = center
        if let (point, time) = lifted, now >= time, now - time <= 0.15 { position = point }
        lifted = nil
        guard let point = position else { return nil }
        didClick = center != nil
        return Gesture(k: secondary ? "secondary" : "click", t: date, d: 0, p: [point.pair])
    }
    private func finish(at now: TimeInterval) -> Gesture? {
        guard !didClick, let first = path.first,
            path.contains(where: { first.distance($0) >= 3 })
        else { return nil }
        let n = min(48, path.count)
        let points = (0..<n).map { i in path[Int((Double(i * (path.count - 1)) / Double(n - 1)).rounded())].pair
        }
        return Gesture(
            k: "swipe", t: startDate, d: Int(min(86_400_000, max(0, (now - start) * 1000))), p: points)
    }
}

final class Glass: NSView {
    var sequence = TouchSequence()
    var events = [Gesture]()
    var changed: () -> Void = {}
    override var isFlipped: Bool { true }
    override var acceptsFirstResponder: Bool { true }
    override init(frame: NSRect) {
        super.init(frame: frame)
        allowedTouchTypes = [.indirect]
        wantsRestingTouches = false
    }
    required init?(coder: NSCoder) { fatalError() }

    private func store(_ gesture: Gesture?) {
        if let item = gesture, events.count < 10000 {
            events.append(item)
            if events.count == 10000 { sequence.running = false }
            changed()
        }
        needsDisplay = true
    }
    private var now: Int64 { Int64(Date().timeIntervalSince1970 * 1000) }
    private func track(_ event: NSEvent) {
        guard sequence.running, window?.isKeyWindow == true else { return }
        let contacts = event.touches(matching: .touching, in: self)
            .filter { $0.type == .indirect && !$0.isResting }.map(\.normalizedPosition)
        let result = sequence.sample(contacts, at: event.timestamp, date: now)
        store(result)
    }
    override func touchesBegan(with event: NSEvent) { track(event) }
    override func touchesMoved(with event: NSEvent) { track(event) }
    override func touchesEnded(with event: NSEvent) { track(event) }
    override func touchesCancelled(with event: NSEvent) {
        sequence.reset()
        needsDisplay = true
    }
    override func mouseDown(with event: NSEvent) {
        guard window?.isKeyWindow == true else { return }
        let result = sequence.click(
            secondary: event.modifierFlags.contains(.control), at: event.timestamp, date: now)
        store(result)
    }
    override func rightMouseDown(with event: NSEvent) {
        guard window?.isKeyWindow == true else { return }
        let result = sequence.click(secondary: true, at: event.timestamp, date: now)
        store(result)
    }
    override func scrollWheel(with event: NSEvent) { /* Touch samples own the geometry. */  }

    override func draw(_ dirty: NSRect) {
        let frame = bounds.insetBy(dx: 2, dy: 2)
        let surface = NSBezierPath(roundedRect: frame, xRadius: 28, yRadius: 28)
        NSGradient(starting: .init(white: 0.8, alpha: 1), ending: .init(white: 0.39, alpha: 1))?.draw(
            in: surface, angle: 80)
        NSColor(white: 0.35, alpha: 1).setStroke()
        surface.lineWidth = 1
        surface.stroke()
        NSGraphicsContext.saveGraphicsState()
        let inner = frame.insetBy(dx: 2.8, dy: 2.8)
        let glass = NSBezierPath(roundedRect: inner, xRadius: 25.2, yRadius: 25.2)
        NSGradient(starting: .init(white: 0.16, alpha: 1), ending: .init(white: 0.11, alpha: 1))?.draw(
            in: glass, angle: 62)
        NSColor(white: 0.065, alpha: 1).setStroke()
        glass.lineWidth = 1.9
        glass.stroke()
        glass.addClip()
        func drawPath(_ points: [[Double]], opacity: Double, secondary: Bool, arrow: Bool) {
            guard let first = points.first else { return }
            func loc(_ pair: [Double]) -> CGPoint {
                CGPoint(x: inner.minX + pair[0] * inner.width, y: inner.minY + pair[1] * inner.height)
            }
            let start = loc(first)
            NSColor(white: 1, alpha: opacity).set()
            let mark = NSBezierPath(ovalIn: NSRect(x: start.x - 3, y: start.y - 3, width: 6, height: 6))
            if secondary { mark.stroke() } else { mark.fill() }
            let line = NSBezierPath()
            line.lineWidth = 1.5
            line.lineCapStyle = .round
            line.lineJoinStyle = .round
            line.move(to: start)
            for pair in points.dropFirst() { line.line(to: loc(pair)) }
            if arrow, let last = points.last {
                let end = loc(last)
                if let before = points.lazy.reversed().map(loc).first(where: {
                    hypot(end.x - $0.x, end.y - $0.y) > 5
                }) {
                    let a = atan2(end.y - before.y, end.x - before.x)
                    for offset in [-0.57, 0.57] {
                        line.move(to: end)
                        line.line(to: CGPoint(x: end.x - 7 * cos(a + offset), y: end.y - 7 * sin(a + offset)))
                    }
                }
            }
            line.stroke()
        }
        let recent = events.suffix(350)
        for (i, item) in recent.enumerated() {
            let opacity = max(0.18, 0.9 - Double(recent.count - i - 1) * 0.035)
            drawPath(item.p, opacity: opacity, secondary: item.k == "secondary", arrow: item.k == "swipe")
        }
        drawPath(sequence.path.map(\.pair), opacity: 1, secondary: false, arrow: false)
        if events.isEmpty && sequence.path.isEmpty {
            let text =
                (sequence.running ? "Click or swipe on your trackpad" : "Start a session to record") as NSString
            let style: [NSAttributedString.Key: Any] = [
                .font: NSFont.systemFont(ofSize: 15, weight: .medium),
                .foregroundColor: NSColor.secondaryLabelColor,
            ]
            let size = text.size(withAttributes: style)
            text.draw(
                at: CGPoint(x: frame.midX - size.width / 2, y: frame.midY - size.height / 2),
                withAttributes: style)
        }
        NSGraphicsContext.restoreGraphicsState()
    }
}

final class Recorder: NSObject, NSApplicationDelegate, NSWindowDelegate {
    private var window: NSWindow!
    private let glass = Glass(frame: NSRect(x: 24, y: 82, width: 560, height: 402))
    private let button = NSButton(title: "Start session", target: nil, action: nil)
    private let save = NSButton(title: "Save JSON…", target: nil, action: nil)
    private let status = NSTextField(labelWithString: "")
    private var savedCount = 0
    private func label(_ text: String, y: CGFloat) -> NSTextField {
        let field = NSTextField(labelWithString: text)
        field.frame = NSRect(x: 27, y: y, width: 554, height: 20)
        field.font = .systemFont(ofSize: 13)
        field.textColor = .secondaryLabelColor
        return field
    }
    func applicationDidFinishLaunching(_ note: Notification) {
        let menu = NSMenu()
        let appItem = NSMenuItem()
        let submenu = NSMenu()
        submenu.addItem(
            withTitle: "Quit Ply Trackpad Recorder", action: #selector(NSApplication.terminate(_:)),
            keyEquivalent: "q")
        appItem.submenu = submenu
        menu.addItem(appItem)
        NSApp.mainMenu = menu
        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 608, height: 562),
            styleMask: [.titled, .closable, .miniaturizable], backing: .buffered, defer: false)
        window.title = "Ply Trackpad Recorder"
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = NSColor(white: 0.072, alpha: 1)
        window.isReleasedWhenClosed = false
        window.delegate = self
        let view = window.contentView!
        view.wantsLayer = true
        view.layer?.backgroundColor = window.backgroundColor.cgColor
        view.addSubview(glass)
        status.frame = NSRect(x: 27, y: 512, width: 270, height: 22)
        status.font = .monospacedDigitSystemFont(ofSize: 15, weight: .medium)
        view.addSubview(status)
        for (i, b) in [button, save].enumerated() {
            b.frame = NSRect(x: 311 + i * 143, y: 503, width: 132, height: 38)
            b.bezelStyle = .rounded
            b.target = self
            b.action = i == 0 ? #selector(toggle) : #selector(exportData)
            view.addSubview(b)
        }
        view.addSubview(
            label("Keep the pointer over the pad. Recording pauses when this window loses focus.", y: 45))
        view.addSubview(label("In Trackpad Stats, choose Open trackpad data to load the saved JSON.", y: 24))
        glass.changed = { [weak self] in self?.update() }
        update()
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    private func update() {
        let n = glass.events.count
        let swipes = glass.events.lazy.filter { $0.k == "swipe" }.count
        let clicks = n - swipes
        status.stringValue =
            "\(clicks) \(clicks == 1 ? "click" : "clicks")     \(swipes) \(swipes == 1 ? "swipe" : "swipes")"
        button.title = glass.sequence.running ? "Pause" : n == 0 ? "Start session" : "Resume"
        button.isEnabled = n < 10000
        save.isEnabled = n > 0
        glass.needsDisplay = true
    }
    @objc private func toggle() {
        glass.sequence.running.toggle()
        window.makeFirstResponder(glass)
        update()
    }
    func windowDidResignKey(_ note: Notification) {
        glass.sequence.running = false
        update()
    }
    @objc private func exportData() {
        glass.sequence.running = false
        update()
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.json]
        panel.nameFieldStringValue = "Ply-Trackpad.json"
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            try JSONEncoder().encode(Recording(glass.events)).write(to: url, options: .atomic)
            savedCount = glass.events.count
        } catch { NSApp.presentError(error) }
    }
    private func mayClose() -> Bool {
        guard savedCount != glass.events.count else { return true }
        let alert = NSAlert()
        alert.messageText = "Discard unsaved gestures?"
        alert.informativeText = "Your recording only exists in this window until you save it."
        alert.addButton(withTitle: "Keep session")
        alert.addButton(withTitle: "Discard")
        return alert.runModal() == .alertSecondButtonReturn
    }
    func windowShouldClose(_ sender: NSWindow) -> Bool { mayClose() }
    func windowWillClose(_ note: Notification) { savedCount = glass.events.count }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        mayClose() ? .terminateNow : .terminateCancel
    }
}

@MainActor
func runRecorder() {
    let app = NSApplication.shared
    let delegate = Recorder()
    app.setActivationPolicy(.regular)
    app.delegate = delegate
    withExtendedLifetime(delegate) { app.run() }
}

if CommandLine.arguments.contains("--self-test") {
    var s = TouchSequence()
    let stamp: Int64 = 1_798_790_500_000
    let left = CGPoint(x: 0.25, y: 0.72)
    let right = CGPoint(x: 0.75, y: 0.72)
    precondition(s.sample([left], at: 1, date: stamp) == nil && s.path.isEmpty)
    s.running = true
    precondition(s.click(secondary: false, at: 1.1, date: stamp) == nil)
    _ = s.sample([left], at: 2, date: stamp)
    let click = s.click(secondary: false, at: 2.1, date: stamp)!
    precondition(click.p == [[0.25, 0.28]])
    precondition(s.sample([], at: 2.2, date: stamp) == nil)
    _ = s.sample([right], at: 3, date: stamp)
    _ = s.sample([], at: 3.1, date: stamp)
    let secondary = s.click(secondary: true, at: 3.15, date: stamp + 1000)!
    precondition(secondary.p == [[0.75, 0.28]])
    _ = s.sample([left], at: 4, date: stamp)
    _ = s.sample([left, right], at: 4.1, date: stamp + 2000)
    _ = s.sample([CGPoint(x: 0.25, y: 0.3), CGPoint(x: 0.75, y: 0.3)], at: 4.25, date: stamp)
    _ = s.sample([right], at: 4.41, date: stamp)
    let swipe = s.sample([], at: 4.46, date: stamp)!
    precondition(swipe.k == "swipe" && swipe.p == [[0.5, 0.28], [0.5, 0.7]])
    _ = s.sample([left], at: 5, date: stamp)
    s.running = false
    precondition(s.path.isEmpty)
    print(String(decoding: try JSONEncoder().encode(Recording([click, secondary, swipe])), as: UTF8.self))
} else {
    MainActor.assumeIsolated { runRecorder() }
}
