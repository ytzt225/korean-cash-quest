package com.koreancashquest.app

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject
import java.util.Locale

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var koreanVoice = false
    private val pending = ArrayDeque<String>()
    private var retry = 0

    private val REQ_AUDIO = 1001
    private val REQ_SPEECH = 1002
    private var speechPending = false

    @Suppress("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.cacheMode = WebSettings.LOAD_CACHE_ELSE_NETWORK
        webView.settings.allowFileAccess = true
        webView.settings.allowContentAccess = true
        webView.settings.mediaPlaybackRequiresUserGesture = false
        webView.addJavascriptInterface(TtsBridge(), "AndroidTTS")
        webView.addJavascriptInterface(SpeechBridge(), "AndroidSTT")
        webView.loadUrl("file:///android_asset/index.html")
        setContentView(webView)

        setupTts()
    }

    private fun setupTts() {
        try { tts?.shutdown() } catch (_: Exception) {}
        tts = null
        ttsReady = false
        koreanVoice = false

        tts = TextToSpeech(this) { status ->
            if (status != TextToSpeech.SUCCESS) {
                if (retry < 3) {
                    retry++
                    Handler(Looper.getMainLooper()).postDelayed({ setupTts() }, 700)
                } else {
                    notifyJs("window.onTtsError && window.onTtsError()")
                }
                return@TextToSpeech
            }
            val engine = tts ?: return@TextToSpeech

            koreanVoice = tryKorean(engine)

            // 无论是否找到韩语音色都算就绪：没有韩语数据时至少能出声
            ttsReady = true
            try { engine.setSpeechRate(0.85f) } catch (_: Exception) {}
            try {
                engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}
                    override fun onDone(utteranceId: String?) {}
                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {}
                    override fun onError(utteranceId: String?, errorCode: Int) {
                        notifyJs("window.onTtsError && window.onTtsError()")
                    }
                })
            } catch (_: Exception) {}

            flushPending()
            if (koreanVoice) notifyJs("window.onTtsReady && window.onTtsReady()")
            else notifyJs("window.onTtsNoKorean && window.onTtsNoKorean()")
        }
    }

    private fun tryKorean(engine: TextToSpeech): Boolean {
        try {
            val koVoice = engine.voices?.firstOrNull { it.locale.language == "ko" }
            if (koVoice != null) {
                engine.voice = koVoice
                val r0 = engine.setLanguage(Locale.KOREA)
                if (r0 != TextToSpeech.LANG_MISSING_DATA && r0 != TextToSpeech.LANG_NOT_SUPPORTED) return true
            }
        } catch (_: Exception) {}

        val a = try { engine.isLanguageAvailable(Locale.KOREA) } catch (_: Exception) { TextToSpeech.LANG_NOT_SUPPORTED }
        if (a != TextToSpeech.LANG_MISSING_DATA && a != TextToSpeech.LANG_NOT_SUPPORTED) {
            val r = try { engine.setLanguage(Locale.KOREA) } catch (_: Exception) { TextToSpeech.LANG_NOT_SUPPORTED }
            if (r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED) return true
        }
        val b = try { engine.isLanguageAvailable(Locale.KOREAN) } catch (_: Exception) { TextToSpeech.LANG_NOT_SUPPORTED }
        if (b != TextToSpeech.LANG_MISSING_DATA && b != TextToSpeech.LANG_NOT_SUPPORTED) {
            val r2 = try { engine.setLanguage(Locale.KOREAN) } catch (_: Exception) { TextToSpeech.LANG_NOT_SUPPORTED }
            if (r2 != TextToSpeech.LANG_MISSING_DATA && r2 != TextToSpeech.LANG_NOT_SUPPORTED) return true
        }
        return false
    }

    private fun speakNow(text: String) {
        val engine = tts
        if (engine == null || !ttsReady) {
            pending.addLast(text)
            while (pending.size > 8) pending.removeFirst()
            return
        }
        try {
            if (koreanVoice) {
                try { engine.setLanguage(Locale.KOREA) } catch (_: Exception) {}
            }
            engine.setSpeechRate(0.85f)
            engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ksp_" + System.nanoTime())
        } catch (_: Exception) {
            notifyJs("window.onTtsError && window.onTtsError()")
        }
    }

    private fun flushPending() {
        while (pending.isNotEmpty()) speakNow(pending.removeFirst())
    }

    private fun notifyJs(code: String) {
        if (!::webView.isInitialized) return
        runOnUiThread { try { webView.evaluateJavascript(code, null) } catch (_: Exception) {} }
    }

    /* ---------- 语音输入：系统语音识别（韩语） ---------- */
    inner class SpeechBridge {
        @JavascriptInterface
        fun start() {
            runOnUiThread { beginVoice() }
        }

        @JavascriptInterface
        fun available(): Boolean = hasRecognizer()
    }

    private fun hasRecognizer(): Boolean {
        return try {
            packageManager.queryIntentActivities(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH), 0).isNotEmpty()
        } catch (_: Exception) { false }
    }

    private fun beginVoice() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            speechPending = true
            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_AUDIO)
            return
        }
        launchRecognizer()
    }

    private fun launchRecognizer() {
        val it = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR")
        it.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ko-KR")
        it.putExtra(RecognizerIntent.EXTRA_PROMPT, "说一句韩语")
        it.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        try {
            startActivityForResult(it, REQ_SPEECH)
        } catch (_: Exception) {
            notifyJs("window.onVoiceError && window.onVoiceError('本机没有语音识别服务，请用键盘麦克风输入')")
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_AUDIO && speechPending) {
            speechPending = false
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) launchRecognizer()
            else notifyJs("window.onVoiceError && window.onVoiceError('没有麦克风权限，语音输入用不了')")
        }
    }

    @Deprecated("Deprecated in Android")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQ_SPEECH) return
        if (resultCode != RESULT_OK || data == null) {
            notifyJs("window.onVoiceError && window.onVoiceError('没听到内容，再说一次')")
            return
        }
        val list = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
        val text = list?.firstOrNull().orEmpty()
        if (text.isBlank()) {
            notifyJs("window.onVoiceError && window.onVoiceError('没听清，再说一次')")
        } else {
            notifyJs("window.onVoiceResult && window.onVoiceResult(" + JSONObject.quote(text) + ")")
        }
    }

    inner class TtsBridge {
        @JavascriptInterface
        fun speak(text: String) {
            if (text.isBlank()) return
            runOnUiThread { speakNow(text) }
        }

        @JavascriptInterface
        fun isReady(): Boolean = ttsReady

        @JavascriptInterface
        fun hasKorean(): Boolean = koreanVoice

        @JavascriptInterface
        fun openTtsSettings() {
            runOnUiThread {
                try {
                    startActivity(Intent("com.android.settings.TTS_SETTINGS"))
                    return@runOnUiThread
                } catch (_: Exception) {}
                try {
                    startActivity(Intent(Settings.ACTION_SETTINGS))
                } catch (_: Exception) {}
            }
        }
    }

    @Deprecated("Deprecated in Android")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }

    override fun onDestroy() {
        try { tts?.stop() } catch (_: Exception) {}
        try { tts?.shutdown() } catch (_: Exception) {}
        tts = null
        super.onDestroy()
    }
}
