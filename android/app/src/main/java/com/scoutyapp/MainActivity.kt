package com.scoutyapp

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentResolver
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Log
import androidx.core.app.NotificationCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.bridge.Arguments
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.modules.core.DeviceEventManagerModule

class MainActivity : ReactActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    
    // Android 8.0以上でカスタム着信音のNotificationChannelを作成
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      createCallNotificationChannel()
    }
    
    // 通話通知からの起動をチェック
    checkForIncomingCall()
  }
  
  override fun onNewIntent(intent: Intent?) {
    super.onNewIntent(intent)
    setIntent(intent)
    checkForIncomingCall()
  }
  
  private fun checkForIncomingCall() {
    val isIncomingCall = intent.getBooleanExtra("incoming_call", false)
    if (isIncomingCall) {
      val callerName = intent.getStringExtra("caller_name") ?: "不明"
      val callerId = intent.getStringExtra("caller_id") ?: ""
      
      Log.d("MainActivity", "通話通知からの起動を検出: $callerName")
      
      // React NativeにCallKeep起動を通知
      val params = Arguments.createMap().apply {
        putBoolean("isIncomingCall", true)
        putString("callerName", callerName)
        putString("callerId", callerId)
      }
      
      try {
        val reactContext = reactNativeHost.reactInstanceManager.currentReactContext
        reactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          ?.emit("onIncomingCallFromBackground", params)
      } catch (e: Exception) {
        Log.e("MainActivity", "React Nativeイベント送信エラー", e)
      }
    }
  }

  private fun createCallNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val notificationChannel = NotificationChannel(
        "scouty_call_channel",
        "Scouty通話",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        setShowBadge(true)
        description = "Scoutyアプリの通話通知"
        
        // カスタム着信音を設定
        val audioAttributes = AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
        
        setSound(
          Uri.parse("${ContentResolver.SCHEME_ANDROID_RESOURCE}://$packageName/raw/ringtone"),
          audioAttributes
        )
        
        enableVibration(true)
        vibrationPattern = longArrayOf(400, 400)
        lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
      }
      
      val manager = getSystemService(NotificationManager::class.java)
      manager.createNotificationChannel(notificationChannel)
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "ScoutyApp"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
