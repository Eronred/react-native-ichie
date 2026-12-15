import ExpoModulesCore

public class IchieModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Ichie")

    Function("haptic") { (kind: String) in
      DispatchQueue.main.async { Haptics.play(kind) }
    }

    View(IchieGridView.self) {
      Events("onCellPress", "onCellLongPress", "onCellDrag", "onCellDragEnd")

      Prop("cells") { (view: IchieGridView, cells: [CellRecord]) in
        view.canvas.cells = cells
      }
      Prop("styles") { (view: IchieGridView, styles: [StyleRecord]) in
        view.canvas.styles = styles
      }
      Prop("columns") { (view: IchieGridView, columns: Int) in
        view.canvas.columns = max(1, columns)
      }
      Prop("gap") { (view: IchieGridView, gap: Double) in
        view.canvas.gap = CGFloat(gap)
      }
      Prop("dragEnabled") { (view: IchieGridView, enabled: Bool) in
        view.canvas.dragEnabled = enabled
      }
      Prop("haptics") { (view: IchieGridView, enabled: Bool) in
        view.canvas.haptics = enabled
      }
      Prop("animated") { (view: IchieGridView, animated: Bool) in
        view.canvas.animated = animated
      }
      Prop("rtl") { (view: IchieGridView, rtl: Bool) in
        view.canvas.isRTL = rtl
      }
    }

    View(IchieTouchLockView.self) {
      Prop("locked") { (view: IchieTouchLockView, locked: Bool) in
        view.locked = locked
      }
    }
  }
}
