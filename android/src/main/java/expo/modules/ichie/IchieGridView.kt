package expo.modules.ichie

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.text.TextPaint
import android.text.TextUtils
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.View
import android.widget.Button
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.customview.widget.ExploreByTouchHelper
import com.facebook.react.common.assets.ReactFontManager
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

/** Draws the whole grid on one Canvas: one view, no child views per day. */
@SuppressLint("ViewConstructor")
class IchieGridView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onCellPress by EventDispatcher<Map<String, Any>>()
  private val onCellLongPress by EventDispatcher<Map<String, Any>>()
  private val onCellDrag by EventDispatcher<Map<String, Any>>()
  private val onCellDragEnd by EventDispatcher<Map<String, Any>>()

  /** After a long press, report the day under the finger each time it changes. */
  var dragEnabled: Boolean = false
  var haptics: Boolean = false

  /** The day last reported by a drag in progress. */
  private var dragCell: String? = null

  /** A level fill or progress arc that changes on a day already shown springs to its new value. */
  var animated: Boolean = true

  private class Spring(var value: Double, var velocity: Double, val target: Double) {
    /** One step of a lightly underdamped spring; false once it has settled. */
    fun step(dt: Double): Boolean {
      velocity += (-180 * (value - target) - 18 * velocity) * dt
      value += velocity * dt
      if (abs(value - target) < 0.001 && abs(velocity) < 0.01) {
        value = target
        return false
      }
      return true
    }
  }

  private var fillSprings = HashMap<String, Spring>()
  private var progressSprings = HashMap<String, Spring>()
  private var lastFrameNanos = 0L

  /**
   * Days that stay on screen with a new level start from what they show now. Days that
   * were not there (another page) just appear.
   */
  private fun startSprings(old: List<CellRecord>) {
    val fills = HashMap<String, Spring>()
    val arcs = HashMap<String, Spring>()
    if (animated && isAttachedToWindow && old.isNotEmpty() && ValueAnimator.areAnimatorsEnabled()) {
      val before = old.associateBy { it.id }
      for (cell in cells) {
        val was = before[cell.id] ?: continue
        val fill = fillSprings[cell.id]
        val shownFill = fill?.value ?: was.fill
        if (abs(shownFill - cell.fill) > 0.001) {
          fills[cell.id] = Spring(shownFill, fill?.velocity ?: 0.0, cell.fill)
        }
        if (was.progress < 0 || cell.progress < 0) continue
        val arc = progressSprings[cell.id]
        val shownArc = arc?.value ?: was.progress
        if (abs(shownArc - cell.progress) > 0.001) {
          arcs[cell.id] = Spring(shownArc, arc?.velocity ?: 0.0, cell.progress)
        }
      }
    }
    if (fillSprings.isEmpty() && progressSprings.isEmpty()) lastFrameNanos = 0L
    fillSprings = fills
    progressSprings = arcs
  }

  /** Moves the springs on by the time since the last frame and asks for another while any runs. */
  private fun stepSprings() {
    if (fillSprings.isEmpty() && progressSprings.isEmpty()) return
    val now = System.nanoTime()
    val dt = if (lastFrameNanos == 0L) 1.0 / 60 else min((now - lastFrameNanos) / 1e9, 1.0 / 30)
    lastFrameNanos = now
    fillSprings.values.removeAll { !it.step(dt) }
    progressSprings.values.removeAll { !it.step(dt) }
    if (fillSprings.isEmpty() && progressSprings.isEmpty()) lastFrameNanos = 0L
    postInvalidateOnAnimation()
  }

  var cells: List<CellRecord> = emptyList()
    set(value) {
      val old = field
      field = value
      startSprings(old)
      invalidate()
      accessibility.invalidateRoot()
    }
  var styles: List<StyleRecord> = emptyList()
    set(value) {
      field = value
      typefaceCache.clear()
      invalidate()
    }
  var columns: Int = 7
    set(value) {
      field = value
      invalidate()
    }

  /** In dp */
  var gap: Float = 0f
    set(value) {
      field = value
      invalidate()
    }

  /** React Native's layout direction, so the grid mirrors exactly when the weekday row does. */
  var rtl: Boolean = false
    set(value) {
      field = value
      invalidate()
    }

  private val density = resources.displayMetrics.density
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val textPaint = TextPaint(Paint.ANTI_ALIAS_FLAG)
  private val path = Path()
  private val shape = RectF()
  private val tmp = RectF()
  private val periodRect = RectF()
  private val typefaceCache = HashMap<String, Typeface>()

  private val gestures = GestureDetector(
    context,
    object : GestureDetector.SimpleOnGestureListener() {
      override fun onDown(e: MotionEvent): Boolean = pressableCell(e.x, e.y) != null

      override fun onSingleTapUp(e: MotionEvent): Boolean {
        val cell = pressableCell(e.x, e.y) ?: return false
        playSoundEffect(android.view.SoundEffectConstants.CLICK)
        if (haptics) performHapticFeedback(hapticConstant("selection"))
        onCellPress(mapOf("id" to cell.id))
        return true
      }

      override fun onLongPress(e: MotionEvent) {
        val cell = pressableCell(e.x, e.y) ?: return
        performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS)
        onCellLongPress(mapOf("id" to cell.id))
        if (dragEnabled) {
          // Keep the pager and any list around the calendar from taking the drag.
          parent?.requestDisallowInterceptTouchEvent(true)
          dragCell = cell.id
          onCellDrag(mapOf("id" to cell.id))
        }
      }
    }
  )

  /** Follows the finger after a long press. Returns false when no drag is in progress. */
  private fun trackDrag(event: MotionEvent): Boolean {
    if (dragCell == null) return false
    when (event.actionMasked) {
      MotionEvent.ACTION_MOVE -> {
        val cell = pressableCell(event.x, event.y)
        if (cell != null && cell.id != dragCell) {
          dragCell = cell.id
          if (haptics) performHapticFeedback(hapticConstant("selection"))
          onCellDrag(mapOf("id" to cell.id))
        }
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        dragCell = null
        onCellDragEnd(emptyMap())
      }
    }
    return true
  }

  init {
    setWillNotDraw(false)
  }

  // Geometry (pixels)

  private val gapPx: Float get() = gap * density
  private val rowCount: Int get() = if (cells.isEmpty()) 0 else ceil(cells.size / columns.toDouble()).toInt()
  private val isRtl: Boolean get() = rtl
  private val cellWidth: Float get() = max(0f, (width - gapPx * (columns - 1)) / columns)
  private val cellHeight: Float
    get() {
      val rows = max(rowCount, 1)
      return max(0f, (height - gapPx * (rows - 1)) / rows)
    }

  private fun cellRect(index: Int, out: RectF) {
    val row = index / columns
    var col = index % columns
    if (isRtl) col = columns - 1 - col
    val left = col * (cellWidth + gapPx)
    val top = row * (cellHeight + gapPx)
    out.set(left, top, left + cellWidth, top + cellHeight)
  }

  /** Index of the visible cell under a point, or null. */
  private fun cellIndexAt(x: Float, y: Float): Int? {
    val w = cellWidth
    val h = cellHeight
    if (w <= 0f || h <= 0f || x < 0f || y < 0f) return null
    var col = (x / (w + gapPx)).toInt()
    val row = (y / (h + gapPx)).toInt()
    if (col >= columns) return null
    if (isRtl) col = columns - 1 - col
    val index = row * columns + col
    if (index >= cells.size) return null
    cellRect(index, tmp)
    if (!tmp.contains(x, y) || cells[index].hidden) return null
    return index
  }

  private fun pressableCell(x: Float, y: Float): CellRecord? {
    val cell = cells[cellIndexAt(x, y) ?: return null]
    return if (cell.disabled) null else cell
  }

  // Accessibility: one virtual node per day, so TalkBack reads and activates each of them.

  private val accessibility = object : ExploreByTouchHelper(this) {
    private val bounds = RectF()

    override fun getVirtualViewAt(x: Float, y: Float): Int = cellIndexAt(x, y) ?: INVALID_ID

    override fun getVisibleVirtualViews(virtualViewIds: MutableList<Int>) {
      for ((index, cell) in cells.withIndex()) if (!cell.hidden) virtualViewIds.add(index)
    }

    override fun onPopulateNodeForVirtualView(virtualViewId: Int, node: AccessibilityNodeInfoCompat) {
      val cell = cells.getOrNull(virtualViewId)
      if (cell == null) {
        // The cells changed under TalkBack: a node still needs a description and bounds.
        node.contentDescription = ""
        node.setBoundsInParent(Rect(0, 0, 1, 1))
        return
      }
      cellRect(virtualViewId, bounds)
      node.setBoundsInParent(Rect(bounds.left.toInt(), bounds.top.toInt(), bounds.right.toInt(), bounds.bottom.toInt()))
      node.contentDescription = cell.a11y
      node.className = Button::class.java.name
      node.isEnabled = !cell.disabled
      node.isSelected = cell.selected
      if (!cell.disabled) {
        node.isClickable = true
        node.addAction(AccessibilityNodeInfoCompat.ACTION_CLICK)
        node.addAction(AccessibilityNodeInfoCompat.ACTION_LONG_CLICK)
      }
    }

    override fun onPerformActionForVirtualView(virtualViewId: Int, action: Int, arguments: Bundle?): Boolean {
      val cell = cells.getOrNull(virtualViewId) ?: return false
      if (cell.disabled) return false
      when (action) {
        AccessibilityNodeInfoCompat.ACTION_CLICK -> onCellPress(mapOf("id" to cell.id))
        AccessibilityNodeInfoCompat.ACTION_LONG_CLICK -> onCellLongPress(mapOf("id" to cell.id))
        else -> return false
      }
      return true
    }
  }

  init {
    // After `accessibility` exists: initialisers run in the order they are written.
    ViewCompat.setAccessibilityDelegate(this, accessibility)
  }

  override fun dispatchHoverEvent(event: MotionEvent): Boolean {
    return accessibility.dispatchHoverEvent(event) || super.dispatchHoverEvent(event)
  }

  @SuppressLint("ClickableViewAccessibility")
  override fun onTouchEvent(event: MotionEvent): Boolean {
    return trackDrag(event) || gestures.onTouchEvent(event) || super.onTouchEvent(event)
  }

  // Drawing

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (styles.isEmpty()) return
    stepSprings()
    for ((index, cell) in cells.withIndex()) {
      if (cell.hidden || cell.s < 0 || cell.s >= styles.size) continue
      cellRect(index, tmp)
      drawCell(canvas, cell, styles[cell.s], tmp)
    }
  }

  private fun buildShapePath(style: StyleRecord, grow: Float) {
    path.reset()
    tmp.set(shape.left - grow, shape.top - grow, shape.right + grow, shape.bottom + grow)
    when (style.shape) {
      "circle" -> path.addOval(tmp, Path.Direction.CW)
      "roundedRect" -> {
        val r = max(0f, style.cornerRadius.toFloat() * density + grow)
        path.addRoundRect(tmp, r, r, Path.Direction.CW)
      }
      else -> path.addRect(tmp, Path.Direction.CW)
    }
  }

  private fun drawCell(canvas: Canvas, cell: CellRecord, style: StyleRecord, cellRect: RectF) {
    val inset = style.inset.toFloat() * density
    shape.set(cellRect.left + inset, cellRect.top + inset, cellRect.right - inset, cellRect.bottom - inset)
    if (shape.width() <= 0f || shape.height() <= 0f) return
    if (style.shape == "circle") {
      val d = min(shape.width(), shape.height())
      val cx = shape.centerX()
      val cy = shape.centerY()
      shape.set(cx - d / 2, cy - d / 2, cx + d / 2, cy + d / 2)
    }
    val hasShape = style.shape != "none"

    val layered = style.opacity < 1.0
    if (layered) {
      val ringOut = ((style.ringGap + style.ringWidth) * density).toFloat() + 1f
      canvas.saveLayerAlpha(
        shape.left - ringOut, shape.top - ringOut, shape.right + ringOut, shape.bottom + ringOut,
        (style.opacity.coerceIn(0.0, 1.0) * 255).toInt()
      )
    }

    // 0. Period bands, behind everything else
    drawPeriods(canvas, cell.periods, style, cellRect)

    // 1. Background
    if (hasShape && Color.alpha(style.backgroundColor) > 0) {
      buildShapePath(style, 0f)
      paint.style = Paint.Style.FILL
      paint.color = style.backgroundColor
      canvas.drawPath(path, paint)
    }

    // 1b. Image, filling the shape
    val bitmap = cell.image?.let { ImageStore.get(context, it, this) }
    if (bitmap != null) {
      buildShapePath(style, 0f)
      canvas.save()
      canvas.clipPath(path)
      val scale = max(shape.width() / bitmap.width, shape.height() / bitmap.height)
      val w = bitmap.width * scale
      val h = bitmap.height * scale
      tmp.set(shape.centerX() - w / 2, shape.centerY() - h / 2, shape.centerX() + w / 2, shape.centerY() + h / 2)
      paint.style = Paint.Style.FILL
      paint.color = Color.BLACK
      paint.isFilterBitmap = true
      canvas.drawBitmap(bitmap, null, tmp, paint)
      canvas.restore()
    }

    // 2. Level fill, clipped to the shape
    val fill = fillSprings[cell.id]?.value ?: cell.fill
    if (fill > 0 && Color.alpha(style.fillColor) > 0) {
      buildShapePath(style, 0f)
      canvas.save()
      canvas.clipPath(path)
      val h = shape.height() * min(fill, 1.0).toFloat()
      paint.style = Paint.Style.FILL
      paint.color = style.fillColor
      canvas.drawRect(shape.left, shape.bottom - h, shape.right, shape.bottom, paint)
      canvas.restore()
    }

    // 3. Border (inside the shape)
    if (hasShape && style.borderWidth > 0 && Color.alpha(style.borderColor) > 0) {
      val w = style.borderWidth.toFloat() * density
      buildShapePath(style, -w / 2)
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = w
      paint.color = style.borderColor
      canvas.drawPath(path, paint)
    }

    // 3b. Progress: an arc inside the shape, clockwise from the top
    if (cell.progress >= 0 && style.progressWidth > 0) {
      val w = style.progressWidth.toFloat() * density
      val radius = min(shape.width(), shape.height()) / 2 - w / 2
      if (radius > 0f) {
        tmp.set(shape.centerX() - radius, shape.centerY() - radius, shape.centerX() + radius, shape.centerY() + radius)
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = w
        if (Color.alpha(style.progressTrackColor) > 0) {
          paint.color = style.progressTrackColor
          canvas.drawOval(tmp, paint)
        }
        val progress = max(0.0, progressSprings[cell.id]?.value ?: cell.progress)
        if (progress > 0 && Color.alpha(style.progressColor) > 0) {
          paint.color = style.progressColor
          paint.strokeCap = Paint.Cap.ROUND
          canvas.drawArc(tmp, -90f, 360f * min(progress, 1.0).toFloat(), false, paint)
          paint.strokeCap = Paint.Cap.BUTT
        }
      }
    }

    // 4. Outer ring
    if (style.ringWidth > 0 && Color.alpha(style.ringColor) > 0) {
      val w = style.ringWidth.toFloat() * density
      buildShapePath(style, style.ringGap.toFloat() * density + w / 2)
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = w
      paint.color = style.ringColor
      canvas.drawPath(path, paint)
    }

    // 5. Label, glyph and lines
    val glyph = cell.glyph ?: ""
    val hasGlyph = glyph.isNotEmpty()
    val showLabel = !style.labelHidden && !(hasGlyph && !style.labelTopLeft)
    val lines = cell.lines.take(max(0, style.maxLines))
    val lineSpacing = 2f * density
    val labelSize = style.fontSize.toFloat() * density
    val lineSize = style.lineFontSize.toFloat() * density
    val glyphSize = style.glyphSize.toFloat() * density
    val labelTypeface = typeface(style.fontFamily, style.fontWeight)
    val lineTypeface = typeface(style.lineFontFamily ?: style.fontFamily, style.lineFontWeight)
    val caption = cell.caption ?: ""
    val captionSize = style.captionFontSize.toFloat() * density
    val captionTypeface = typeface(style.fontFamily, 500)
    val captionGap = 2f * density

    if (style.labelTopLeft) {
      val padX = 6f * density
      var y = shape.top + 5f * density
      val width = shape.width() - padX * 2
      if (caption.isNotEmpty()) {
        val h = setText(captionSize, captionTypeface, style.captionColor)
        drawText(canvas, caption, shape.left + padX, y, width, Paint.Align.LEFT)
        y += h + captionGap
      }
      if (showLabel) {
        val h = setText(labelSize, labelTypeface, style.textColor)
        drawText(canvas, cell.label, shape.left + padX, y, width, Paint.Align.LEFT)
        y += h
      }
      for (line in lines) {
        y += lineSpacing
        val h = setText(lineSize, lineTypeface, style.lineColor)
        if (y + h > shape.bottom - 2f * density) break
        drawLine(canvas, line, style, shape.left + padX, y, width, h)
        y += h
      }
      if (hasGlyph) {
        val h = setText(glyphSize, Typeface.DEFAULT, style.textColor)
        drawText(canvas, glyph, shape.left, shape.centerY() - h / 2, shape.width(), Paint.Align.CENTER)
      }
    } else {
      val headText = if (hasGlyph) glyph else if (showLabel) cell.label else ""
      val headHeight = if (headText.isEmpty()) 0f else {
        if (hasGlyph) setText(glyphSize, Typeface.DEFAULT, style.textColor)
        else setText(labelSize, labelTypeface, style.textColor)
      }
      val lineHeight = if (lines.isEmpty()) 0f else setText(lineSize, lineTypeface, style.lineColor)
      val captionHeight =
        if (caption.isEmpty()) 0f else setText(captionSize, captionTypeface, style.captionColor) + captionGap
      var y = shape.centerY() - (captionHeight + headHeight + lines.size * (lineHeight + lineSpacing)) / 2
      if (caption.isNotEmpty()) {
        setText(captionSize, captionTypeface, style.captionColor)
        drawText(canvas, caption, shape.left, y, shape.width(), Paint.Align.CENTER)
        y += captionHeight
      }
      if (headText.isNotEmpty()) {
        if (hasGlyph) setText(glyphSize, Typeface.DEFAULT, style.textColor)
        else setText(labelSize, labelTypeface, style.textColor)
        drawText(canvas, headText, shape.left, y, shape.width(), Paint.Align.CENTER)
        y += headHeight
      }
      for (line in lines) {
        y += lineSpacing
        setText(lineSize, lineTypeface, style.lineColor)
        drawLine(canvas, line, style, shape.left + 4f * density, y, shape.width() - 8f * density, lineHeight)
        y += lineHeight
      }
    }

    // 6. Badge: a band across the bottom of the shape
    val badge = cell.badge ?: ""
    if (badge.isNotEmpty()) {
      val pad = 2f * density
      val h = setText(style.badgeFontSize.toFloat() * density, typeface(style.fontFamily, 700), style.badgeTextColor)
      canvas.save()
      if (hasShape) {
        buildShapePath(style, 0f)
        canvas.clipPath(path)
      }
      paint.style = Paint.Style.FILL
      paint.color = style.badgeColor
      canvas.drawRect(shape.left, shape.bottom - h - pad * 2, shape.right, shape.bottom, paint)
      drawText(canvas, badge, shape.left, shape.bottom - h - pad, shape.width(), Paint.Align.CENTER)
      canvas.restore()
    }

    // 7. Dots
    if (cell.dots.isNotEmpty()) {
      val size = style.dotSize.toFloat() * density
      val spacing = style.dotSpacing.toFloat() * density
      val total = cell.dots.size * size + (cell.dots.size - 1) * spacing
      var x = shape.centerX() - total / 2
      val cy = shape.bottom - style.dotOffset.toFloat() * density - size / 2
      paint.style = Paint.Style.FILL
      for (dot in cell.dots) {
        if (Color.alpha(dot) > 0) {
          paint.color = dot
          canvas.drawCircle(x + size / 2, cy, size / 2, paint)
        }
        x += size + spacing
      }
    }

    if (layered) canvas.restore()
  }

  /**
   * Bands that join with those of the neighbouring days. A band reaches half a gap past the
   * cell unless the period starts or ends here, where it stops at the shape and is rounded.
   * Uses `shape`, so it runs after the shape of the cell is known.
   */
  private fun drawPeriods(canvas: Canvas, periods: List<PeriodRecord>, style: StyleRecord, cellRect: RectF) {
    if (periods.isEmpty()) return
    val thin = style.periodHeight > 0
    // Whole pixels: neighbouring cells overlap, and soft edges would show where they do.
    val height = if (thin) Math.round(style.periodHeight.toFloat() * density).toFloat() else shape.height()
    val inset = style.inset.toFloat() * density
    val near = if (thin) cellRect.left + inset else shape.left
    val far = if (thin) cellRect.right - inset else shape.right
    val stackGap = 2f * density
    paint.style = Paint.Style.FILL
    for ((index, period) in periods.withIndex()) {
      if (Color.alpha(period.c) == 0) continue
      val starts = period.p == 0 || period.p == 1
      val ends = period.p == 0 || period.p == 3
      // In right-to-left the period starts on the right.
      val roundLeft = if (isRtl) ends else starts
      val roundRight = if (isRtl) starts else ends
      val left = if (roundLeft) near else cellRect.left - gapPx / 2 - 1f
      val right = if (roundRight) far else cellRect.right + gapPx / 2 + 1f
      val top = if (thin) Math.round(cellRect.bottom - inset - (index + 1) * height - index * stackGap).toFloat() else shape.top
      val r = height / 2
      val l = if (roundLeft) r else 0f
      val rr = if (roundRight) r else 0f
      path.reset()
      periodRect.set(left, top, right, top + height)
      path.addRoundRect(periodRect, floatArrayOf(l, l, rr, rr, rr, rr, l, l), Path.Direction.CW)
      paint.color = period.c
      canvas.drawPath(path, paint)
    }
  }

  /** Configures `textPaint` and returns its line height. */
  private fun setText(size: Float, typeface: Typeface, color: Int): Float {
    textPaint.textSize = size
    textPaint.typeface = typeface
    textPaint.color = color
    val fm = textPaint.fontMetrics
    return fm.descent - fm.ascent
  }

  /** Draws one truncated line of text whose top edge is at `top`, using the current `textPaint`. */
  private fun drawText(canvas: Canvas, text: String, left: Float, top: Float, width: Float, align: Paint.Align) {
    if (width <= 0f) return
    val fitted = TextUtils.ellipsize(text, textPaint, width, TextUtils.TruncateAt.END).toString()
    val baseline = top - textPaint.fontMetrics.ascent
    val rtl = isRtl
    textPaint.textAlign = when {
      align == Paint.Align.CENTER -> Paint.Align.CENTER
      rtl -> Paint.Align.RIGHT
      else -> Paint.Align.LEFT
    }
    val x = when (textPaint.textAlign) {
      Paint.Align.CENTER -> left + width / 2
      Paint.Align.RIGHT -> left + width
      else -> left
    }
    canvas.drawText(fitted, x, baseline, textPaint)
  }

  private fun drawLine(
    canvas: Canvas, line: LineRecord, style: StyleRecord, x: Float, y: Float, width: Float, height: Float
  ) {
    if (style.lineBarHidden) {
      drawText(canvas, line.t, x, y, width, if (style.labelTopLeft) Paint.Align.LEFT else Paint.Align.CENTER)
      return
    }
    val bar = 2f * density
    val barGap = 2f * density
    val barLeft = if (isRtl) x + width - bar else x
    paint.style = Paint.Style.FILL
    paint.color = line.c
    canvas.drawRect(barLeft, y + density, barLeft + bar, y + height - density, paint)
    val textLeft = if (isRtl) x else x + bar + barGap
    drawText(canvas, line.t, textLeft, y, width - bar - barGap, Paint.Align.LEFT)
  }

  private fun typeface(family: String?, weight: Int): Typeface {
    val key = "${family ?: ""}|$weight"
    return typefaceCache.getOrPut(key) {
      if (family.isNullOrEmpty()) weighted(Typeface.DEFAULT, weight) else namedTypeface(family, weight)
    }
  }

  /**
   * A font the app ships, found as React Native's own text finds it: loaded with expo-font,
   * registered natively or in `assets/fonts`. Otherwise a system family.
   */
  private fun namedTypeface(family: String, weight: Int): Typeface {
    val fonts = ReactFontManager.getInstance()
    val bold = weight >= 700
    val found = fonts.getTypeface(family, weight, false, context.assets)
    if (found != Typeface.create(family, if (bold) Typeface.BOLD else Typeface.NORMAL)) return found
    // Nothing was found under the name, or an app font without a bold face.
    val system = Typeface.create(family, Typeface.NORMAL)
    val regular = if (bold) fonts.getTypeface(family, 400, false, context.assets) else found
    return if (regular != system) regular else weighted(system, weight)
  }

  private fun weighted(base: Typeface, weight: Int): Typeface =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      Typeface.create(base, weight.coerceIn(1, 1000), false)
    } else {
      Typeface.create(base, if (weight >= 600) Typeface.BOLD else Typeface.NORMAL)
    }
}
