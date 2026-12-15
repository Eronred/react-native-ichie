import UIKit

/// Feedback for presses in the grid and for `haptic()` from JavaScript.
enum Haptics {
  private static let selection = UISelectionFeedbackGenerator()
  private static let impact = UIImpactFeedbackGenerator(style: .medium)

  /// "selection" for a light tick, "impact" for a firmer tap. Call on the main thread.
  static func play(_ kind: String) {
    if kind == "impact" {
      impact.impactOccurred()
    } else {
      selection.selectionChanged()
    }
  }
}

/// Loads and keeps the images drawn inside day cells. `image(for:)` returns what is
/// cached and starts loading the rest; `didLoad` is posted when one arrives.
final class ImageStore {
  static let shared = ImageStore()
  static let didLoad = Notification.Name("IchieImageDidLoad")

  /// Longest side kept, in pixels: cells are small, full-size photos would only cost memory.
  private static let maxPixels: CGFloat = 320

  private let cache = NSCache<NSString, UIImage>()
  /// Main thread only: what is loading, and what failed and is not tried again.
  private var pending = Set<String>()
  private var failed = Set<String>()

  func image(for uri: String) -> UIImage? {
    if let hit = cache.object(forKey: uri as NSString) { return hit }
    guard !pending.contains(uri), !failed.contains(uri) else { return nil }
    guard let url = URL(string: uri) ?? URL(string: "file://" + uri) else {
      failed.insert(uri)
      return nil
    }
    pending.insert(uri)
    let remote = url.scheme == "http" || url.scheme == "https"
    if remote {
      URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
        self?.finish(uri, data: data)
      }.resume()
    } else {
      let local = url.scheme == nil ? URL(fileURLWithPath: uri) : url
      DispatchQueue.global(qos: .userInitiated).async { [weak self] in
        self?.finish(uri, data: try? Data(contentsOf: local))
      }
    }
    return nil
  }

  private func finish(_ uri: String, data: Data?) {
    var image = data.flatMap { UIImage(data: $0) }
    if let full = image {
      let longest = max(full.size.width, full.size.height) * full.scale
      if longest > ImageStore.maxPixels {
        let ratio = ImageStore.maxPixels / longest
        let size = CGSize(width: full.size.width * full.scale * ratio, height: full.size.height * full.scale * ratio)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        image = UIGraphicsImageRenderer(size: size, format: format).image { _ in
          full.draw(in: CGRect(origin: .zero, size: size))
        }
      }
    }
    DispatchQueue.main.async {
      self.pending.remove(uri)
      if let image {
        self.cache.setObject(image, forKey: uri as NSString)
        NotificationCenter.default.post(name: ImageStore.didLoad, object: nil)
      } else {
        self.failed.insert(uri)
      }
    }
  }
}
