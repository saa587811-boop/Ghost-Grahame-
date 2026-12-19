package com.sb13.app

import android.Manifest
import android.app.Activity
import android.app.KeyguardManager
import android.app.admin.DevicePolicyManager
import android.provider.Settings
import org.json.JSONObject
import java.io.File
import android.webkit.JavascriptInterface
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.PorterDuff
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.view.Gravity
import android.view.View
import android.webkit.*
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private lateinit var rootLayout: FrameLayout
    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorMessageText: TextView

    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var pendingMediaRequest: PermissionRequest? = null
    private var pendingMediaResources: Array<String> = emptyArray()

    private var connectivityManager: ConnectivityManager? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    private var mainFrameLoadFailed = false

    private val fileRequest = 1001
    private val mediaPermissionRequest = 1002
    private val locationPermissionRequest = 1003

    private val appHost = "sb13-app.onrender.com"
    private val startUrl = "https://$appHost"

    private fun isTrustedOrigin(uri: Uri?): Boolean {
        return uri?.scheme == "https" && uri.host == appHost
    }


    /**
     * Read-only device diagnostics exposed to the trusted SB13 WebView.
     * This does not inspect other apps' private data or upload device information.
     */
    private inner class Sb13SecurityBridge {
        @JavascriptInterface
        fun getDeviceSecurityReport(): String {
            if (!isTrustedOrigin(Uri.parse(webView.url ?: ""))) {
                return JSONObject().put("available", false)
                    .put("error", "Origine non autorisée").toString()
            }

            val report = JSONObject()
            val keyguard = getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
            val devicePolicy = getSystemService(Context.DEVICE_POLICY_SERVICE) as? DevicePolicyManager
            val connectivity = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            val network = connectivity?.activeNetwork
            val capabilities = if (network != null) connectivity.getNetworkCapabilities(network) else null
            val flags = applicationInfo.flags
            val rootPaths = listOf(
                "/system/bin/su", "/system/xbin/su", "/sbin/su",
                "/system/bin/.ext/.su", "/system/app/Superuser.apk"
            )
            val rootPathFound = rootPaths.any { File(it).exists() }
            val testKeys = Build.TAGS?.contains("test-keys", ignoreCase = true) == true
            val adbEnabled = try {
                Settings.Global.getInt(contentResolver, Settings.Global.ADB_ENABLED, 0) == 1
            } catch (_: Exception) { false }
            val devOptions = try {
                Settings.Global.getInt(contentResolver, Settings.Global.DEVELOPMENT_SETTINGS_ENABLED, 0) == 1
            } catch (_: Exception) { false }
            val encryption = try {
                devicePolicy?.storageEncryptionStatus ?: DevicePolicyManager.ENCRYPTION_STATUS_UNSUPPORTED
            } catch (_: Exception) { DevicePolicyManager.ENCRYPTION_STATUS_UNSUPPORTED }
            val encryptionLabel = when (encryption) {
                DevicePolicyManager.ENCRYPTION_STATUS_ACTIVE -> "active"
                DevicePolicyManager.ENCRYPTION_STATUS_INACTIVE -> "inactive"
                DevicePolicyManager.ENCRYPTION_STATUS_ACTIVATING -> "activating"
                DevicePolicyManager.ENCRYPTION_STATUS_ACTIVE_PER_USER -> "active_per_user"
                DevicePolicyManager.ENCRYPTION_STATUS_UNSUPPORTED -> "unsupported_or_unknown"
                else -> "unknown"
            }

            report.put("available", true)
            report.put("androidRelease", Build.VERSION.RELEASE ?: "inconnue")
            report.put("androidSdk", Build.VERSION.SDK_INT)
            report.put("securityPatch", if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) Build.VERSION.SECURITY_PATCH else "non disponible")
            report.put("screenLock", keyguard?.isDeviceSecure == true)
            report.put("encryption", encryptionLabel)
            report.put("adbEnabled", adbEnabled)
            report.put("developerOptions", devOptions)
            report.put("rootIndicators", rootPathFound || testKeys)
            report.put("rootPathFound", rootPathFound)
            report.put("testKeys", testKeys)
            report.put("networkConnected", capabilities?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true)
            report.put("networkValidated", capabilities?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true)
            report.put("appDebuggable", (flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0)
            report.put("checkedAt", System.currentTimeMillis())
            report.put("privacy", "Diagnostic local en lecture seule. Aucune donnée envoyée.")
            return report.toString()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        rootLayout = FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                setGeolocationEnabled(true)
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                allowFileAccess = false
                allowContentAccess = true
                loadWithOverviewMode = true
                useWideViewPort = true
                javaScriptCanOpenWindowsAutomatically = false
                setSupportMultipleWindows(false)
            }
        }

        progressBar = ProgressBar(
            this, null, android.R.attr.progressBarStyleHorizontal
        ).apply {
            max = 100
            progress = 0
            visibility = View.GONE
            indeterminateDrawable?.setColorFilter(
                Color.parseColor("#FF1E2D"), PorterDuff.Mode.SRC_IN
            )
            progressDrawable?.setColorFilter(
                Color.parseColor("#FF1E2D"), PorterDuff.Mode.SRC_IN
            )
        }

        errorOverlay = buildErrorOverlay()

        rootLayout.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        rootLayout.addView(
            progressBar,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, 8, Gravity.TOP
            )
        )
        rootLayout.addView(
            errorOverlay,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )

        setContentView(rootLayout)

        webView.addJavascriptInterface(Sb13SecurityBridge(), "SB13Security")

        setupWebChromeClient()
        setupWebViewClient()
        setupDownloadListener()
        registerNetworkCallback()

        if (savedInstanceState == null) {
            webView.loadUrl(startUrl)
        } else {
            val restored = webView.restoreState(savedInstanceState)
            if (restored == null) webView.loadUrl(startUrl)
        }
    }

    private fun buildErrorOverlay(): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0A0A0A"))
            setPadding(48, 48, 48, 48)
            visibility = View.GONE

            errorMessageText = TextView(this@MainActivity).apply {
                text = "Connexion impossible à SB13"
                setTextColor(Color.WHITE)
                textSize = 18f
                gravity = Gravity.CENTER
            }

            val retryButton = Button(this@MainActivity).apply {
                text = "RÉESSAYER"
                setBackgroundColor(Color.parseColor("#FF1E2D"))
                setTextColor(Color.WHITE)
                setOnClickListener {
                    mainFrameLoadFailed = false
                    errorOverlay.visibility = View.GONE
                    progressBar.visibility = View.VISIBLE
                    webView.loadUrl(startUrl)
                }
            }

            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = 32 }

            addView(errorMessageText)
            addView(retryButton, lp)
        }
    }

    private fun setupWebChromeClient() {
        webView.webChromeClient = object : WebChromeClient() {

            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress in 1..99) {
                    progressBar.visibility = View.VISIBLE
                    progressBar.progress = newProgress
                } else {
                    progressBar.progress = 100
                    progressBar.visibility = View.GONE
                }
            }

            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                resetFileCallback()
                fileCallback = callback
                return try {
                    startActivityForResult(params.createIntent(), fileRequest)
                    true
                } catch (e: Exception) {
                    resetFileCallback()
                    Toast.makeText(
                        this@MainActivity,
                        "Impossible d'ouvrir les fichiers",
                        Toast.LENGTH_SHORT
                    ).show()
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    if (!isTrustedOrigin(request.origin)) {
                        request.deny()
                        return@runOnUiThread
                    }

                    val allowed = request.resources.filter { resource ->
                        resource == PermissionRequest.RESOURCE_VIDEO_CAPTURE ||
                            resource == PermissionRequest.RESOURCE_AUDIO_CAPTURE ||
                            resource == PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID
                    }.toTypedArray()

                    if (allowed.isEmpty()) {
                        request.deny()
                        return@runOnUiThread
                    }

                    val missing = mutableListOf<String>()

                    if (allowed.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) &&
                        !hasPermission(Manifest.permission.CAMERA)
                    ) missing.add(Manifest.permission.CAMERA)

                    if (allowed.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) &&
                        !hasPermission(Manifest.permission.RECORD_AUDIO)
                    ) missing.add(Manifest.permission.RECORD_AUDIO)

                    if (missing.isNotEmpty() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        pendingMediaRequest?.deny()
                        pendingMediaRequest = request
                        pendingMediaResources = allowed
                        requestPermissions(missing.toTypedArray(), mediaPermissionRequest)
                    } else {
                        request.grant(allowed)
                    }
                }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                if (origin == null || callback == null) return

                if (!isTrustedOrigin(Uri.parse(origin))) {
                    callback.invoke(origin, false, false)
                    return
                }

                if (hasLocationPermission()) {
                    callback.invoke(origin, true, false)
                    return
                }

                pendingGeoOrigin = origin
                pendingGeoCallback = callback

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    requestPermissions(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        ),
                        locationPermissionRequest
                    )
                } else {
                    callback.invoke(origin, true, false)
                }
            }
        }
    }

    private fun setupWebViewClient() {
        webView.webViewClient = object : WebViewClient() {

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                if (isTrustedOrigin(uri)) return false

                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (e: ActivityNotFoundException) {
                    Toast.makeText(
                        this@MainActivity,
                        "Aucune application disponible pour ce lien",
                        Toast.LENGTH_SHORT
                    ).show()
                    true
                }
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                mainFrameLoadFailed = false
                errorOverlay.visibility = View.GONE
                progressBar.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                progressBar.visibility = View.GONE
                if (!mainFrameLoadFailed) {
                    errorOverlay.visibility = View.GONE
                    title = "SB13"
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    mainFrameLoadFailed = true
                    progressBar.visibility = View.GONE
                    errorMessageText.text =
                        error?.description?.toString()?.takeIf { it.isNotBlank() }
                            ?: "Erreur réseau lors du chargement de SB13"
                    errorOverlay.visibility = View.VISIBLE
                }
            }

            override fun onReceivedHttpError(
                view: WebView?,
                request: WebResourceRequest?,
                errorResponse: WebResourceResponse?
            ) {
                super.onReceivedHttpError(view, request, errorResponse)
                if (request?.isForMainFrame == true) {
                    mainFrameLoadFailed = true
                    progressBar.visibility = View.GONE
                    val status = errorResponse?.statusCode ?: 0
                    errorMessageText.text = "Le serveur SB13 a répondu avec une erreur HTTP $status."
                    errorOverlay.visibility = View.VISIBLE
                }
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler?,
                error: android.net.http.SslError?
            ) {
                handler?.cancel()
                mainFrameLoadFailed = true
                progressBar.visibility = View.GONE
                errorMessageText.text = "Connexion sécurisée impossible. Vérifie la date, l'heure et le réseau du téléphone."
                errorOverlay.visibility = View.VISIBLE
            }
        }
    }

    private fun setupDownloadListener() {
        webView.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            try {
                val request = DownloadManager.Request(Uri.parse(url)).apply {
                    setMimeType(mimeType)
                    addRequestHeader("User-Agent", userAgent)
                    val fileName = URLUtil.guessFileName(
                        url, contentDisposition, mimeType
                    )
                    setTitle(fileName)
                    setDescription("Téléchargement SB13")
                    setNotificationVisibility(
                        DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
                    )
                    setDestinationInExternalPublicDir(
                        Environment.DIRECTORY_DOWNLOADS, fileName
                    )
                }
                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(request)
                Toast.makeText(this, "Téléchargement démarré", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(
                    this, "Impossible de télécharger le fichier", Toast.LENGTH_SHORT
                ).show()
            }
        }
    }

    private fun registerNetworkCallback() {
        val cm = getSystemService(
            Context.CONNECTIVITY_SERVICE
        ) as? ConnectivityManager ?: return
        connectivityManager = cm

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                runOnUiThread {
                    if (errorOverlay.visibility == View.VISIBLE) {
                        mainFrameLoadFailed = false
                        errorOverlay.visibility = View.GONE
                        progressBar.visibility = View.VISIBLE
                        webView.loadUrl(startUrl)
                    }
                }
            }
        }

        networkCallback = callback
        try {
            val request = NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build()
            cm.registerNetworkCallback(request, callback)
        } catch (_: Exception) {
        }
    }

    private fun unregisterNetworkCallback() {
        val callback = networkCallback ?: return
        try {
            connectivityManager?.unregisterNetworkCallback(callback)
        } catch (_: Exception) {
        }
        networkCallback = null
    }

    private fun hasPermission(permission: String): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
            checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasLocationPermission(): Boolean {
        return hasPermission(Manifest.permission.ACCESS_FINE_LOCATION) ||
            hasPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
    }

    private fun resetFileCallback() {
        fileCallback?.onReceiveValue(null)
        fileCallback = null
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)

        when (requestCode) {
            mediaPermissionRequest -> {
                val request = pendingMediaRequest ?: return
                val allowed = pendingMediaResources
                pendingMediaRequest = null
                pendingMediaResources = emptyArray()

                val finalResources = allowed.filter { resource ->
                    when (resource) {
                        PermissionRequest.RESOURCE_VIDEO_CAPTURE ->
                            hasPermission(Manifest.permission.CAMERA)
                        PermissionRequest.RESOURCE_AUDIO_CAPTURE ->
                            hasPermission(Manifest.permission.RECORD_AUDIO)
                        else -> true
                    }
                }.toTypedArray()

                if (finalResources.isNotEmpty()) request.grant(finalResources)
                else request.deny()
            }

            locationPermissionRequest -> {
                val origin = pendingGeoOrigin
                val granted = hasLocationPermission()
                if (origin != null) {
                    pendingGeoCallback?.invoke(origin, granted, false)
                }
                pendingGeoOrigin = null
                pendingGeoCallback = null
            }
        }
    }

    @Deprecated("Deprecated in Android")
    override fun onActivityResult(
        requestCode: Int,
        resultCode: Int,
        data: Intent?
    ) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == fileRequest) {
            val callback = fileCallback ?: return
            val result = if (resultCode == Activity.RESULT_OK) {
                WebChromeClient.FileChooserParams.parseResult(resultCode, data)
            } else null
            callback.onReceiveValue(result)
            fileCallback = null
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    override fun onDestroy() {
        unregisterNetworkCallback()
        resetFileCallback()
        val geoOrigin = pendingGeoOrigin
        if (geoOrigin != null) {
            pendingGeoCallback?.invoke(geoOrigin, false, false)
        }
        pendingGeoCallback = null
        pendingGeoOrigin = null
        pendingMediaRequest?.deny()
        pendingMediaRequest = null
        pendingMediaResources = emptyArray()
        webView.stopLoading()
        webView.webChromeClient = null
        webView.destroy()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Android")
    override fun onBackPressed() {
        if (errorOverlay.visibility == View.VISIBLE) {
            errorOverlay.visibility = View.GONE
            return
        }
        if (webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }
}
