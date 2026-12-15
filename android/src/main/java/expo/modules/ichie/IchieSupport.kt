package expo.modules.ichie

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.util.LruCache
import android.view.HapticFeedbackConstants
import android.view.View
import java.io.InputStream
import java.net.URL
import java.util.Collections
import java.util.WeakHashMap
import java.util.concurrent.Executors

/** "selection" for a light tick, "impact" for a firmer tap. */
fun hapticConstant(kind: String): Int =
  if (kind == "impact") HapticFeedbackConstants.LONG_PRESS else HapticFeedbackConstants.CLOCK_TICK

/**
 * Loads and keeps the images drawn inside day cells. `get` returns what is cached and
 * starts loading the rest; the views that asked are redrawn when their image arrives.
 */
object ImageStore {
  /** Longest side kept, in pixels: cells are small, full-size photos would only cost memory. */
  private const val MAX_PIXELS = 320

  private val cache = LruCache<String, Bitmap>(64)
  private val loader = Executors.newFixedThreadPool(2)
  private val main = Handler(Looper.getMainLooper())

  // Main thread only.
  private val pending = HashSet<String>()
  private val failed = HashSet<String>()
  private val waiting: MutableSet<View> = Collections.newSetFromMap(WeakHashMap())

  fun get(context: Context, uri: String, view: View): Bitmap? {
    cache.get(uri)?.let { return it }
    if (failed.contains(uri)) return null
    waiting.add(view)
    if (!pending.add(uri)) return null
    val app = context.applicationContext
    loader.execute {
      val bitmap = runCatching { decode(app, uri) }.getOrNull()
      main.post {
        pending.remove(uri)
        if (bitmap == null) {
          failed.add(uri)
        } else {
          cache.put(uri, bitmap)
          for (waiter in waiting) waiter.invalidate()
          if (pending.isEmpty()) waiting.clear()
        }
      }
    }
    return null
  }

  private fun open(context: Context, uri: String): InputStream? {
    val parsed = Uri.parse(uri)
    return when (parsed.scheme) {
      "http", "https" -> URL(uri).openStream()
      "file" -> parsed.path?.let { java.io.File(it).inputStream() }
      "content", "android.resource" -> context.contentResolver.openInputStream(parsed)
      "data" -> Base64.decode(uri.substringAfter(","), Base64.DEFAULT).inputStream()
      null -> {
        // A release build names bundled images by their drawable resource.
        val id = context.resources.getIdentifier(uri, "drawable", context.packageName)
        if (id != 0) context.resources.openRawResource(id) else java.io.File(uri).inputStream()
      }
      else -> null
    }
  }

  private fun decode(context: Context, uri: String): Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    val stream = open(context, uri) ?: return null
    stream.use { BitmapFactory.decodeStream(it, null, bounds) }
    if (bounds.outWidth <= 0) return null
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= MAX_PIXELS) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    return open(context, uri)?.use { BitmapFactory.decodeStream(it, null, options) }
  }
}
