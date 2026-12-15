import ExpoModulesCore
import UIKit

/// A plain container. While `locked`, the touch that is down inside it belongs to its
/// content: no scroll view and no swipe-back gesture around it can take the touch over.
/// React Native's own touch handling goes on as before.
final class IchieTouchLockView: ExpoView {
  private let recognizer = TouchLockRecognizer()

  var locked: Bool {
    get { recognizer.locked }
    set { recognizer.locked = newValue }
  }

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addGestureRecognizer(recognizer)
  }
}

/// Recognizes nothing by itself. Once it is locked with a finger down it begins, and a
/// gesture that has begun makes the ones that are still waiting fail. React Native's
/// touch handler is not among them: it refuses to be prevented from inside its surface.
private final class TouchLockRecognizer: UIGestureRecognizer {
  private var touches = 0

  var locked = false {
    didSet {
      if locked, !oldValue, touches > 0, state == .possible { state = .began }
    }
  }

  init() {
    super.init(target: nil, action: nil)
    cancelsTouchesInView = false
    delaysTouchesBegan = false
    delaysTouchesEnded = false
  }

  override func touchesBegan(_ began: Set<UITouch>, with event: UIEvent) {
    touches += began.count
    if locked, state == .possible { state = .began }
  }

  override func touchesMoved(_ moved: Set<UITouch>, with event: UIEvent) {
    if state == .began { state = .changed }
  }

  override func touchesEnded(_ ended: Set<UITouch>, with event: UIEvent) {
    finish(ended.count, recognized: .ended)
  }

  override func touchesCancelled(_ cancelled: Set<UITouch>, with event: UIEvent) {
    finish(cancelled.count, recognized: .cancelled)
  }

  override func reset() {
    touches = 0
  }

  private func finish(_ count: Int, recognized: UIGestureRecognizer.State) {
    touches = max(0, touches - count)
    guard touches == 0 else { return }
    state = state == .possible ? .failed : recognized
  }
}
