import ExpoModulesCore

struct LineRecord: Record {
  @Field var t: String = ""
  @Field var c: Int = 0
}

struct PeriodRecord: Record {
  @Field var c: Int = 0
  /// 0 single, 1 start, 2 middle, 3 end
  @Field var p: Int = 0
}

struct CellRecord: Record {
  @Field var id: String = ""
  @Field var label: String = ""
  /// Index into the styles array
  @Field var s: Int = 0
  @Field var fill: Double = 0
  /// 0–1, drawn as an arc; negative for none
  @Field var progress: Double = -1
  @Field var image: String?
  @Field var lines: [LineRecord] = []
  @Field var glyph: String?
  @Field var dots: [Int] = []
  @Field var caption: String?
  @Field var badge: String?
  @Field var periods: [PeriodRecord] = []
  @Field var a11y: String = ""
  @Field var disabled: Bool = false
  @Field var selected: Bool = false
  @Field var hidden: Bool = false
}

struct StyleRecord: Record {
  @Field var shape: String = "none"
  @Field var cornerRadius: Double = 8
  @Field var inset: Double = 2
  @Field var backgroundColor: Int = 0
  @Field var borderColor: Int = 0
  @Field var borderWidth: Double = 0
  @Field var fillColor: Int = 0
  @Field var ringColor: Int = 0
  @Field var ringWidth: Double = 0
  @Field var ringGap: Double = 2
  @Field var textColor: Int = 0
  @Field var fontSize: Double = 16
  @Field var fontWeight: Int = 400
  @Field var fontFamily: String?
  @Field var labelTopLeft: Bool = false
  @Field var labelHidden: Bool = false
  @Field var lineColor: Int = 0
  @Field var lineFontSize: Double = 8
  @Field var lineFontFamily: String?
  @Field var lineFontWeight: Int = 600
  @Field var lineBarHidden: Bool = false
  @Field var maxLines: Int = 3
  @Field var glyphSize: Double = 18
  @Field var dotSize: Double = 4
  @Field var dotSpacing: Double = 2
  @Field var dotOffset: Double = 4
  @Field var captionColor: Int = 0
  @Field var captionFontSize: Double = 10
  @Field var badgeColor: Int = 0
  @Field var badgeTextColor: Int = 0
  @Field var badgeFontSize: Double = 8
  @Field var periodHeight: Double = 0
  @Field var progressColor: Int = 0
  @Field var progressTrackColor: Int = 0
  @Field var progressWidth: Double = 3
  @Field var opacity: Double = 1
}
