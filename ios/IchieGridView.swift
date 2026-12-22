import ExpoModulesCore
import UIKit

/// Host view registered with React Native. All drawing happens in `canvas`, a plain
/// UIView, so `draw(_:)` is never bypassed by React Native's own layer handling.
final class IchieGridView: ExpoView {
  let onCellPress = EventDispatcher()
  let onCellLongPress = EventDispatcher()
  let onCellDrag = EventDispatcher()
  let onCellDragEnd = EventDispatcher()
  let canvas = GridCanvasView()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    canvas.frame = bounds
    canvas.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    canvas.onPress = { [weak self] id in self?.onCellPress(["id": id]) }
    canvas.onLongPress = { [weak self] id in self?.onCellLongPress(["id": id]) }
    canvas.onDrag = { [weak self] id in self?.onCellDrag(["id": id]) }
    canvas.onDragEnd = { [weak self] in self?.onCellDragEnd([:]) }
    addSubview(canvas)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    canvas.frame = bounds
  }
}

/// Draws the whole grid with CoreGraphics: one view, no subviews per day.
final class GridCanvasView: UIView {
  var cells: [CellRecord] = [] {
    didSet {
      startSprings(from: oldValue)
      invalidate()
    }
  }
  /// A level fill or progress arc that changes on a day already shown springs to its new value.
  var animated = true
  var styles: [StyleRecord] = [] { didSet { fontCache.removeAll(); invalidate() } }
  var columns: Int = 7 { didSet { invalidate() } }
  var gap: CGFloat = 0 { didSet { invalidate() } }
  /// Set from React Native's layout direction. UIKit's own direction is not used: with
  /// `I18nManager.forceRTL` it stays left-to-right while the React weekday row mirrors.
  var isRTL: Bool = false { didSet { invalidate() } }

  var onPress: ((String) -> Void)?
  var onLongPress: ((String) -> Void)?
  /// After a long press, the day under the finger each time it changes.
  var onDrag: ((String) -> Void)?
  var onDragEnd: (() -> Void)?
  var dragEnabled = false
  var haptics = false
  /// The day last reported by a drag in progress.
  private var dragCell: String?

  private var fontCache: [String: UIFont] = [:]
  private var cachedElements: [UIAccessibilityElement]?

  override init(frame: CGRect) {
    super.init(frame: frame)
    isOpaque = false
    backgroundColor = .clear
    contentMode = .redraw
    addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(handleTap(_:))))
    addGestureRecognizer(UILongPressGestureRecognizer(target: self, action: #selector(handleLongPress(_:))))
    imageObserver = NotificationCenter.default.addObserver(
      forName: ImageStore.didLoad, object: nil, queue: .main
    ) { [weak self] _ in self?.setNeedsDisplay() }
  }

  private var imageObserver: NSObjectProtocol?

  deinit {
    if let imageObserver { NotificationCenter.default.removeObserver(imageObserver) }
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  private func invalidate() {
    cachedElements = nil
    setNeedsDisplay()
  }

  // MARK: Springs

  private struct Spring {
    var value: Double
    var velocity: Double
    var target: Double

    /// One step of a lightly underdamped spring; false once it has settled.
    mutating func step(_ dt: Double) -> Bool {
      velocity += (-180 * (value - target) - 18 * velocity) * dt
      value += velocity * dt
      if abs(value - target) < 0.001, abs(velocity) < 0.01 {
        value = target
        return false
      }
      return true
    }
  }

  private var fillSprings: [String: Spring] = [:]
  private var progressSprings: [String: Spring] = [:]
  private var displayLink: CADisplayLink?

  /// Days that stay on screen with a new level start from what they show now. Days that
  /// were not there (another page) just appear.
  private func startSprings(from old: [CellRecord]) {
    guard animated, window != nil, !old.isEmpty, !UIAccessibility.isReduceMotionEnabled else {
      stopSprings()
      return
    }
    let before = Dictionary(old.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
    var fills: [String: Spring] = [:]
    var arcs: [String: Spring] = [:]
    for cell in cells {
      guard let was = before[cell.id] else { continue }
      let fill = fillSprings[cell.id] ?? Spring(value: was.fill, velocity: 0, target: was.fill)
      if abs(fill.value - cell.fill) > 0.001 {
        fills[cell.id] = Spring(value: fill.value, velocity: fill.velocity, target: cell.fill)
      }
      guard was.progress >= 0, cell.progress >= 0 else { continue }
      let arc = progressSprings[cell.id] ?? Spring(value: was.progress, velocity: 0, target: was.progress)
      if abs(arc.value - cell.progress) > 0.001 {
        arcs[cell.id] = Spring(value: arc.value, velocity: arc.velocity, target: cell.progress)
      }
    }
    fillSprings = fills
    progressSprings = arcs
    if fills.isEmpty, arcs.isEmpty {
      stopSprings()
    } else if displayLink == nil {
      let link = CADisplayLink(target: self, selector: #selector(stepSprings(_:)))
      link.add(to: .main, forMode: .common)
      displayLink = link
    }
  }

  private func stopSprings() {
    fillSprings.removeAll()
    progressSprings.removeAll()
    displayLink?.invalidate()
    displayLink = nil
  }

  @objc private func stepSprings(_ link: CADisplayLink) {
    let dt = min(link.targetTimestamp - link.timestamp, 1.0 / 30)
    for (id, var spring) in fillSprings {
      fillSprings[id] = spring.step(dt) ? spring : nil
    }
    for (id, var spring) in progressSprings {
      progressSprings[id] = spring.step(dt) ? spring : nil
    }
    setNeedsDisplay()
    if fillSprings.isEmpty, progressSprings.isEmpty { stopSprings() }
  }

  /// The display link holds the view; let go when it leaves the screen.
  override func willMove(toWindow newWindow: UIWindow?) {
    super.willMove(toWindow: newWindow)
    if newWindow == nil { stopSprings() }
  }

  // MARK: Geometry

  private var rowCount: Int {
    cells.isEmpty ? 0 : Int(ceil(Double(cells.count) / Double(columns)))
  }

  private func cellSize() -> CGSize {
    let rows = max(rowCount, 1)
    let w = (bounds.width - gap * CGFloat(columns - 1)) / CGFloat(columns)
    let h = (bounds.height - gap * CGFloat(rows - 1)) / CGFloat(rows)
    return CGSize(width: max(w, 0), height: max(h, 0))
  }

  private func rect(forCellAt index: Int) -> CGRect {
    let size = cellSize()
    let row = index / columns
    var col = index % columns
    if isRTL { col = columns - 1 - col }
    return CGRect(
      x: CGFloat(col) * (size.width + gap),
      y: CGFloat(row) * (size.height + gap),
      width: size.width,
      height: size.height
    )
  }

  private func cellIndex(at point: CGPoint) -> Int? {
    let size = cellSize()
    guard size.width > 0, size.height > 0 else { return nil }
    var col = Int(point.x / (size.width + gap))
    let row = Int(point.y / (size.height + gap))
    guard col >= 0, col < columns, row >= 0 else { return nil }
    if isRTL { col = columns - 1 - col }
    let index = row * columns + col
    guard index < cells.count, rect(forCellAt: index).contains(point) else { return nil }
    return index
  }

  // MARK: Touch

  private func pressableCell(at point: CGPoint) -> CellRecord? {
    guard let index = cellIndex(at: point) else { return nil }
    let cell = cells[index]
    return cell.hidden || cell.disabled ? nil : cell
  }

  @objc private func handleTap(_ recognizer: UITapGestureRecognizer) {
    if let cell = pressableCell(at: recognizer.location(in: self)) {
      if haptics { Haptics.play("selection") }
      onPress?(cell.id)
    }
  }

  @objc private func handleLongPress(_ recognizer: UILongPressGestureRecognizer) {
    let cell = pressableCell(at: recognizer.location(in: self))
    switch recognizer.state {
    case .began:
      guard let cell else { return }
      if haptics { Haptics.play("impact") }
      onLongPress?(cell.id)
      if dragEnabled {
        dragCell = cell.id
        onDrag?(cell.id)
      }
    case .changed:
      guard dragCell != nil, let cell, cell.id != dragCell else { return }
      dragCell = cell.id
      if haptics { Haptics.play("selection") }
      onDrag?(cell.id)
    case .ended, .cancelled, .failed:
      guard dragCell != nil else { return }
      dragCell = nil
      onDragEnd?()
    default:
      break
    }
  }

  // MARK: Drawing

  override func draw(_ rect: CGRect) {
    guard let ctx = UIGraphicsGetCurrentContext(), !styles.isEmpty else { return }
    for (index, cell) in cells.enumerated() where !cell.hidden {
      let cellRect = self.rect(forCellAt: index)
      guard cellRect.intersects(rect), cell.s >= 0, cell.s < styles.count else { continue }
      draw(cell, style: styles[cell.s], in: cellRect, ctx: ctx)
    }
  }

  private func shapePath(_ style: StyleRecord, rect: CGRect, grow: CGFloat) -> UIBezierPath {
    let r = rect.insetBy(dx: -grow, dy: -grow)
    switch style.shape {
    case "circle":
      return UIBezierPath(ovalIn: r)
    case "roundedRect":
      return UIBezierPath(roundedRect: r, cornerRadius: max(0, CGFloat(style.cornerRadius) + grow))
    default:
      return UIBezierPath(rect: r)
    }
  }

  private func draw(_ cell: CellRecord, style: StyleRecord, in cellRect: CGRect, ctx: CGContext) {
    let inset = CGFloat(style.inset)
    let avail = cellRect.insetBy(dx: inset, dy: inset)
    guard avail.width > 0, avail.height > 0 else { return }
    var shape = avail
    if style.shape == "circle" {
      let d = min(avail.width, avail.height)
      shape = CGRect(x: avail.midX - d / 2, y: avail.midY - d / 2, width: d, height: d)
    }
    let hasShape = style.shape != "none"

    ctx.saveGState()
    defer { ctx.restoreGState() }
    if style.opacity < 1 {
      ctx.setAlpha(CGFloat(style.opacity))
      ctx.beginTransparencyLayer(auxiliaryInfo: nil)
    }
    defer { if style.opacity < 1 { ctx.endTransparencyLayer() } }

    let path = shapePath(style, rect: shape, grow: 0)

    // 0. Period bands, behind everything else
    drawPeriods(cell.periods, style: style, cellRect: cellRect, shape: shape)

    // 1. Background
    if hasShape, let bg = color(style.backgroundColor) {
      bg.setFill()
      path.fill()
    }

    // 1b. Image, filling the shape
    if let uri = cell.image, let image = ImageStore.shared.image(for: uri) {
      ctx.saveGState()
      path.addClip()
      let scale = max(shape.width / image.size.width, shape.height / image.size.height)
      let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
      image.draw(in: CGRect(x: shape.midX - size.width / 2, y: shape.midY - size.height / 2,
                            width: size.width, height: size.height))
      ctx.restoreGState()
    }

    // 2. Level fill, clipped to the shape
    let fill = fillSprings[cell.id]?.value ?? cell.fill
    if fill > 0, let fillColor = color(style.fillColor) {
      ctx.saveGState()
      path.addClip()
      let h = shape.height * CGFloat(min(fill, 1))
      fillColor.setFill()
      ctx.fill(CGRect(x: shape.minX, y: shape.maxY - h, width: shape.width, height: h))
      ctx.restoreGState()
    }

    // 3. Border (inside the shape)
    if hasShape, style.borderWidth > 0, let border = color(style.borderColor) {
      let w = CGFloat(style.borderWidth)
      let p = shapePath(style, rect: shape, grow: -w / 2)
      p.lineWidth = w
      border.setStroke()
      p.stroke()
    }

    // 3b. Progress: an arc inside the shape, clockwise from the top
    if cell.progress >= 0, style.progressWidth > 0 {
      let w = CGFloat(style.progressWidth)
      let radius = min(shape.width, shape.height) / 2 - w / 2
      let center = CGPoint(x: shape.midX, y: shape.midY)
      if radius > 0 {
        if let track = color(style.progressTrackColor) {
          let p = UIBezierPath(arcCenter: center, radius: radius, startAngle: 0, endAngle: 2 * .pi, clockwise: true)
          p.lineWidth = w
          track.setStroke()
          p.stroke()
        }
        let progress = max(0, progressSprings[cell.id]?.value ?? cell.progress)
        if progress > 0, let stroke = color(style.progressColor) {
          let start = -CGFloat.pi / 2
          let p = UIBezierPath(arcCenter: center, radius: radius, startAngle: start,
                               endAngle: start + 2 * .pi * CGFloat(min(progress, 1)), clockwise: true)
          p.lineWidth = w
          p.lineCapStyle = .round
          stroke.setStroke()
          p.stroke()
        }
      }
    }

    // 4. Outer ring
    if style.ringWidth > 0, let ring = color(style.ringColor) {
      let w = CGFloat(style.ringWidth)
      let p = shapePath(style, rect: shape, grow: CGFloat(style.ringGap) + w / 2)
      p.lineWidth = w
      ring.setStroke()
      p.stroke()
    }

    // 5. Label, glyph and lines
    let textColor = color(style.textColor) ?? .clear
    let labelFont = font(family: style.fontFamily, size: CGFloat(style.fontSize), weight: style.fontWeight)
    let lineFont = font(family: style.lineFontFamily ?? style.fontFamily, size: CGFloat(style.lineFontSize), weight: style.lineFontWeight)
    let glyph = cell.glyph ?? ""
    let hasGlyph = !glyph.isEmpty
    let showLabel = !style.labelHidden && !(hasGlyph && !style.labelTopLeft)
    let lines = cell.lines.prefix(max(0, style.maxLines))
    let lineSpacing: CGFloat = 2
    let lineTextColor = color(style.lineColor) ?? .clear
    let caption = cell.caption ?? ""
    let captionFont = font(family: style.fontFamily, size: CGFloat(style.captionFontSize), weight: 500)
    let captionColor = color(style.captionColor) ?? .clear
    let captionGap: CGFloat = 2

    if style.labelTopLeft {
      let padX: CGFloat = 6
      var y = shape.minY + 5
      let width = shape.width - padX * 2
      if !caption.isEmpty {
        drawText(caption, font: captionFont, color: captionColor, alignment: isRTL ? .right : .left,
                 in: CGRect(x: shape.minX + padX, y: y, width: width, height: captionFont.lineHeight))
        y += captionFont.lineHeight + captionGap
      }
      if showLabel {
        drawText(cell.label, font: labelFont, color: textColor, alignment: isRTL ? .right : .left,
                 in: CGRect(x: shape.minX + padX, y: y, width: width, height: labelFont.lineHeight))
        y += labelFont.lineHeight
      }
      for line in lines {
        y += lineSpacing
        if y + lineFont.lineHeight > shape.maxY - 2 { break }
        drawLine(line, style: style, font: lineFont, textColor: lineTextColor, x: shape.minX + padX, y: y, width: width)
        y += lineFont.lineHeight
      }
      if hasGlyph {
        let glyphFont = UIFont.systemFont(ofSize: CGFloat(style.glyphSize))
        drawText(glyph, font: glyphFont, color: textColor, alignment: .center,
                 in: CGRect(x: shape.minX, y: shape.midY - glyphFont.lineHeight / 2,
                            width: shape.width, height: glyphFont.lineHeight))
      }
    } else {
      let glyphFont = UIFont.systemFont(ofSize: CGFloat(style.glyphSize))
      let headFont = hasGlyph ? glyphFont : labelFont
      let headText = hasGlyph ? glyph : (showLabel ? cell.label : "")
      let headHeight = headText.isEmpty ? 0 : headFont.lineHeight
      let linesHeight = CGFloat(lines.count) * (lineFont.lineHeight + lineSpacing)
      let captionHeight = caption.isEmpty ? 0 : captionFont.lineHeight + captionGap
      var y = shape.midY - (captionHeight + headHeight + linesHeight) / 2
      if !caption.isEmpty {
        drawText(caption, font: captionFont, color: captionColor, alignment: .center,
                 in: CGRect(x: shape.minX, y: y, width: shape.width, height: captionFont.lineHeight))
        y += captionHeight
      }
      if !headText.isEmpty {
        drawText(headText, font: headFont, color: textColor, alignment: .center,
                 in: CGRect(x: shape.minX, y: y, width: shape.width, height: headHeight))
        y += headHeight
      }
      for line in lines {
        y += lineSpacing
        drawLine(line, style: style, font: lineFont, textColor: lineTextColor, x: shape.minX + 4, y: y, width: shape.width - 8)
        y += lineFont.lineHeight
      }
    }

    // 6. Badge: a band across the bottom of the shape
    if let badge = cell.badge, !badge.isEmpty {
      let badgeFont = font(family: style.fontFamily, size: CGFloat(style.badgeFontSize), weight: 700)
      let band = CGRect(x: shape.minX, y: shape.maxY - badgeFont.lineHeight - 4,
                        width: shape.width, height: badgeFont.lineHeight + 4)
      ctx.saveGState()
      if hasShape { path.addClip() }
      if let bg = color(style.badgeColor) {
        bg.setFill()
        ctx.fill(band)
      }
      drawText(badge, font: badgeFont, color: color(style.badgeTextColor) ?? .clear, alignment: .center,
               in: band.insetBy(dx: 0, dy: 2))
      ctx.restoreGState()
    }

    // 7. Dots
    if !cell.dots.isEmpty {
      let size = CGFloat(style.dotSize)
      let spacing = CGFloat(style.dotSpacing)
      let total = CGFloat(cell.dots.count) * size + CGFloat(cell.dots.count - 1) * spacing
      var x = shape.midX - total / 2
      let y = shape.maxY - size - CGFloat(style.dotOffset)
      for dot in cell.dots {
        if let c = color(dot) {
          c.setFill()
          ctx.fillEllipse(in: CGRect(x: x, y: y, width: size, height: size))
        }
        x += size + spacing
      }
    }
  }

  /// Bands that join with those of the neighbouring days. A band reaches half a gap past
  /// the cell unless the period starts or ends here, where it stops at the shape and is rounded.
  private func drawPeriods(_ periods: [PeriodRecord], style: StyleRecord, cellRect: CGRect, shape: CGRect) {
    guard !periods.isEmpty else { return }
    let thin = style.periodHeight > 0
    let height = thin ? CGFloat(style.periodHeight) : shape.height
    let inset = CGFloat(style.inset)
    let near = thin ? cellRect.minX + inset : shape.minX
    let far = thin ? cellRect.maxX - inset : shape.maxX
    for (index, period) in periods.enumerated() {
      guard let fill = color(period.c) else { continue }
      let starts = period.p == 0 || period.p == 1
      let ends = period.p == 0 || period.p == 3
      // In right-to-left the period starts on the right.
      let roundLeft = isRTL ? ends : starts
      let roundRight = isRTL ? starts : ends
      let left = roundLeft ? near : cellRect.minX - gap / 2 - 0.5
      let right = roundRight ? far : cellRect.maxX + gap / 2 + 0.5
      let top = thin
        ? cellRect.maxY - inset - CGFloat(index + 1) * height - CGFloat(index) * 2
        : shape.minY
      var corners: UIRectCorner = []
      if roundLeft { corners.formUnion([.topLeft, .bottomLeft]) }
      if roundRight { corners.formUnion([.topRight, .bottomRight]) }
      fill.setFill()
      UIBezierPath(
        roundedRect: CGRect(x: left, y: top, width: max(0, right - left), height: height),
        byRoundingCorners: corners,
        cornerRadii: CGSize(width: height / 2, height: height / 2)
      ).fill()
    }
  }

  private func drawLine(
    _ line: LineRecord, style: StyleRecord, font: UIFont, textColor: UIColor, x: CGFloat, y: CGFloat, width: CGFloat
  ) {
    if style.lineBarHidden {
      let leading: NSTextAlignment = isRTL ? .right : .left
      drawText(line.t, font: font, color: textColor, alignment: style.labelTopLeft ? leading : .center,
               in: CGRect(x: x, y: y, width: max(0, width), height: font.lineHeight))
      return
    }
    let bar: CGFloat = 2
    let leading = isRTL ? x + width - bar : x
    if let c = color(line.c) {
      c.setFill()
      UIRectFill(CGRect(x: leading, y: y + 1, width: bar, height: font.lineHeight - 2))
    }
    let textX = isRTL ? x : x + bar + 2
    drawText(line.t, font: font, color: textColor, alignment: isRTL ? .right : .left,
             in: CGRect(x: textX, y: y, width: max(0, width - bar - 2), height: font.lineHeight))
  }

  private func drawText(_ text: String, font: UIFont, color: UIColor, alignment: NSTextAlignment, in rect: CGRect) {
    let paragraph = NSMutableParagraphStyle()
    paragraph.alignment = alignment
    paragraph.lineBreakMode = .byTruncatingTail
    (text as NSString).draw(
      with: rect,
      options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine],
      attributes: [.font: font, .foregroundColor: color, .paragraphStyle: paragraph],
      context: nil
    )
  }

  private func font(family: String?, size: CGFloat, weight: Int) -> UIFont {
    let key = "\(family ?? "")|\(size)|\(weight)"
    if let cached = fontCache[key] { return cached }
    var result: UIFont?
    if let family, !family.isEmpty {
      if let design = systemDesign(family) {
        // The system font in another design, as React Native's own text does.
        let system = UIFont.systemFont(ofSize: size, weight: fontWeight(weight))
        result = system.fontDescriptor.withDesign(design).map { UIFont(descriptor: $0, size: size) }
      } else {
        result = appFont(family, size: size, weight: fontWeight(weight))
      }
    }
    let resolved = result ?? UIFont.systemFont(ofSize: size, weight: fontWeight(weight))
    fontCache[key] = resolved
    return resolved
  }

  /// A font the app ships, found as React Native's own text finds it: the face of the family
  /// nearest to the weight, or the face of that name. Asking for the family also finds the names
  /// expo-font loads fonts under, which `UIFont(name:)` does not know.
  private func appFont(_ family: String, size: CGFloat, weight: UIFont.Weight) -> UIFont? {
    let faces = UIFont.fontNames(forFamilyName: family).compactMap { UIFont(name: $0, size: size) }
    let slanted: UIFontDescriptor.SymbolicTraits = [.traitItalic, .traitCondensed]
    let upright = faces.filter { $0.fontDescriptor.symbolicTraits.isDisjoint(with: slanted) }
    func distance(_ font: UIFont) -> CGFloat {
      let traits = font.fontDescriptor.object(forKey: .traits) as? [UIFontDescriptor.TraitKey: Any]
      let own = (traits?[.weight] as? NSNumber).map { CGFloat($0.doubleValue) } ?? 0
      return abs(own - weight.rawValue)
    }
    return (upright.isEmpty ? faces : upright).min { distance($0) < distance($1) } ?? UIFont(name: family, size: size)
  }

  private func systemDesign(_ family: String) -> UIFontDescriptor.SystemDesign? {
    switch family {
    case "ui-rounded": return .rounded
    case "ui-serif": return .serif
    case "ui-monospace": return .monospaced
    default: return nil
    }
  }

  private func fontWeight(_ value: Int) -> UIFont.Weight {
    switch value {
    case ..<350: return .light
    case ..<450: return .regular
    case ..<550: return .medium
    case ..<650: return .semibold
    case ..<750: return .bold
    case ..<850: return .heavy
    default: return .black
    }
  }

  /// ARGB integer from React Native's `processColor`. Returns nil when fully transparent.
  private func color(_ value: Int) -> UIColor? {
    let v = UInt32(truncatingIfNeeded: value)
    let a = CGFloat((v >> 24) & 0xff) / 255
    guard a > 0 else { return nil }
    return UIColor(
      red: CGFloat((v >> 16) & 0xff) / 255,
      green: CGFloat((v >> 8) & 0xff) / 255,
      blue: CGFloat(v & 0xff) / 255,
      alpha: a
    )
  }

  // MARK: Accessibility — one element per day

  override var isAccessibilityElement: Bool {
    get { false }
    set {}
  }

  override var accessibilityElements: [Any]? {
    get {
      if let cachedElements { return cachedElements }
      var elements: [UIAccessibilityElement] = []
      for (index, cell) in cells.enumerated() where !cell.hidden {
        let element = UIAccessibilityElement(accessibilityContainer: self)
        element.accessibilityLabel = cell.a11y
        element.accessibilityFrameInContainerSpace = rect(forCellAt: index)
        var traits: UIAccessibilityTraits = .button
        if cell.disabled { traits.insert(.notEnabled) }
        if cell.selected { traits.insert(.selected) }
        element.accessibilityTraits = traits
        elements.append(element)
      }
      cachedElements = elements
      return elements
    }
    set {}
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    cachedElements = nil
  }
}
