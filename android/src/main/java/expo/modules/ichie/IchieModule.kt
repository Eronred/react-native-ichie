package expo.modules.ichie

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class IchieModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Ichie")

    Function("haptic") { kind: String ->
      val view = appContext.currentActivity?.window?.decorView ?: return@Function
      view.post { view.performHapticFeedback(hapticConstant(kind)) }
    }

    View(IchieGridView::class) {
      Events("onCellPress", "onCellLongPress", "onCellDrag", "onCellDragEnd")

      Prop("cells") { view: IchieGridView, cells: List<CellRecord> ->
        view.cells = cells
      }
      Prop("styles") { view: IchieGridView, styles: List<StyleRecord> ->
        view.styles = styles
      }
      Prop("columns") { view: IchieGridView, columns: Int ->
        view.columns = maxOf(1, columns)
      }
      Prop("gap") { view: IchieGridView, gap: Double ->
        view.gap = gap.toFloat()
      }
      Prop("dragEnabled") { view: IchieGridView, enabled: Boolean ->
        view.dragEnabled = enabled
      }
      Prop("haptics") { view: IchieGridView, enabled: Boolean ->
        view.haptics = enabled
      }
      Prop("animated") { view: IchieGridView, animated: Boolean ->
        view.animated = animated
      }
      Prop("rtl") { view: IchieGridView, rtl: Boolean ->
        view.rtl = rtl
      }
    }
  }
}
