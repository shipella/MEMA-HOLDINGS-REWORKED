package tz.co.mema.mema_rtm_app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.core.content.ContextCompat
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {

    private var channel: MethodChannel? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val ch = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL_NAME)
        channel = ch
        ch.setMethodCallHandler { call, result ->
            when (call.method) {
                "startTracking" -> {
                    ContextCompat.startForegroundService(this, Intent(this, RtmLocationService::class.java))
                    result.success(true)
                }
                "stopTracking" -> {
                    stopService(Intent(this, RtmLocationService::class.java))
                    result.success(true)
                }
                "isTracking" -> result.success(RtmLocationService.isRunning)
                "shareText" -> {
                    val text = call.argument<String>("text") ?: ""
                    val send = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_TEXT, text)
                        putExtra(Intent.EXTRA_SUBJECT, "MEMA RTM report")
                    }
                    startActivity(Intent.createChooser(send, "Share report"))
                    result.success(true)
                }
                "getInitialShare" -> {
                    val share = pendingShare
                    pendingShare = null
                    result.success(share)
                }
                else -> result.notImplemented()
            }
        }
        // Deliver a share that arrived before the engine was ready.
        pendingShare?.let { share ->
            pendingShare = null
            ch.invokeMethod("onShareReceived", share)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        handleShareIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleShareIntent(intent)
    }

    private fun handleShareIntent(intent: Intent?) {
        if (intent == null) return
        val action = intent.action ?: return
        if (action != Intent.ACTION_SEND && action != Intent.ACTION_SEND_MULTIPLE) return
        val text = intent.getStringExtra(Intent.EXTRA_TEXT)
        val files = mutableListOf<String>()
        try {
            val uri: Uri? = when (action) {
                Intent.ACTION_SEND -> @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM)
                else -> {
                    @Suppress("DEPRECATION")
                    val list = intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)
                    list?.firstOrNull()
                }
            }
            val uris: List<Uri> = when (action) {
                Intent.ACTION_SEND -> listOfNotNull(uri)
                else -> {
                    @Suppress("DEPRECATION")
                    intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM) ?: emptyList()
                }
            }
            val dir = File(cacheDir, "shared").apply { mkdirs() }
            uris.forEachIndexed { index, u ->
                try {
                    val target = File(dir, "shared_${System.currentTimeMillis()}_$index.jpg")
                    contentResolver.openInputStream(u)?.use { input ->
                        target.outputStream().use { output -> input.copyTo(output) }
                    }
                    if (target.exists() && target.length() > 0) files.add(target.absolutePath)
                } catch (_: Exception) {
                }
            }
        } catch (_: Exception) {
        }
        if (text.isNullOrBlank() && files.isEmpty()) return
        val share = mapOf<String, Any?>(
            "text" to text,
            "files" to files,
        )
        val ch = channel
        if (ch != null) {
            ch.invokeMethod("onShareReceived", share)
        } else {
            pendingShare = share
        }
    }

    companion object {
        private const val CHANNEL_NAME = "tz.co.mema.rtm/native"

        @Volatile
        private var pendingShare: Map<String, Any?>? = null
    }
}
