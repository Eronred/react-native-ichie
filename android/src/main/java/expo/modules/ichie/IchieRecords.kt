package expo.modules.ichie

import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class LineRecord : Record {
  @Field val t: String = ""
  @Field val c: Int = 0
}

class PeriodRecord : Record {
  @Field val c: Int = 0

  /** 0 single, 1 start, 2 middle, 3 end */
  @Field val p: Int = 0
}

class CellRecord : Record {
  @Field val id: String = ""
  @Field val label: String = ""

  /** Index into the styles list */
  @Field val s: Int = 0
  @Field val fill: Double = 0.0

  /** 0–1, drawn as an arc; negative for none */
  @Field val progress: Double = -1.0
  @Field val image: String? = null
  @Field val lines: List<LineRecord> = emptyList()
  @Field val glyph: String? = null
  @Field val dots: List<Int> = emptyList()
  @Field val caption: String? = null
  @Field val badge: String? = null
  @Field val periods: List<PeriodRecord> = emptyList()
  @Field val a11y: String = ""
  @Field val disabled: Boolean = false
  @Field val selected: Boolean = false
  @Field val hidden: Boolean = false
}

class StyleRecord : Record {
  @Field val shape: String = "none"
  @Field val cornerRadius: Double = 8.0
  @Field val inset: Double = 2.0
  @Field val backgroundColor: Int = 0
  @Field val borderColor: Int = 0
  @Field val borderWidth: Double = 0.0
  @Field val fillColor: Int = 0
  @Field val ringColor: Int = 0
  @Field val ringWidth: Double = 0.0
  @Field val ringGap: Double = 2.0
  @Field val textColor: Int = 0
  @Field val fontSize: Double = 16.0
  @Field val fontWeight: Int = 400
  @Field val fontFamily: String? = null
  @Field val labelTopLeft: Boolean = false
  @Field val labelHidden: Boolean = false
  @Field val lineColor: Int = 0
  @Field val lineFontSize: Double = 8.0
  @Field val lineFontFamily: String? = null
  @Field val lineFontWeight: Int = 600
  @Field val lineBarHidden: Boolean = false
  @Field val maxLines: Int = 3
  @Field val glyphSize: Double = 18.0
  @Field val dotSize: Double = 4.0
  @Field val dotSpacing: Double = 2.0
  @Field val dotOffset: Double = 4.0
  @Field val captionColor: Int = 0
  @Field val captionFontSize: Double = 10.0
  @Field val badgeColor: Int = 0
  @Field val badgeTextColor: Int = 0
  @Field val badgeFontSize: Double = 8.0
  @Field val periodHeight: Double = 0.0
  @Field val progressColor: Int = 0
  @Field val progressTrackColor: Int = 0
  @Field val progressWidth: Double = 3.0
  @Field val opacity: Double = 1.0
}
