package com.scoutyapp

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import org.json.JSONObject
import io.wazo.callkeep.RNCallKeepModule

class CallNotificationReceiver : BroadcastReceiver() {
    
    override fun onReceive(context: Context, intent: Intent) {
        Log.d("CallNotificationReceiver", "通知を受信しました")
        
        try {
            // OneSignal通知データを解析
            val notificationData = intent.getStringExtra("notification_data")
            if (notificationData != null) {
                val jsonData = JSONObject(notificationData)
                val additionalData = jsonData.optJSONObject("additionalData")
                
                if (additionalData != null && additionalData.optBoolean("isCall", false)) {
                    Log.d("CallNotificationReceiver", "通話通知を検出 - CallKeepを起動")
                    
                    val callerName = additionalData.optJSONObject("data")?.optString("callerName", "不明") ?: "不明"
                    val callerId = additionalData.optString("user_id", "")
                    
                    // CallKeepでネイティブ着信画面を表示
                    displayIncomingCall(context, callerName, callerId)
                }
            }
        } catch (e: Exception) {
            Log.e("CallNotificationReceiver", "通知処理エラー", e)
        }
    }
    
    private fun displayIncomingCall(context: Context, callerName: String, callerId: String) {
        try {
            // React Nativeアプリを起動してCallKeepを実行
            val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
            launchIntent?.apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("incoming_call", true)
                putExtra("caller_name", callerName)
                putExtra("caller_id", callerId)
            }
            
            if (launchIntent != null) {
                context.startActivity(launchIntent)
                Log.d("CallNotificationReceiver", "アプリを起動してCallKeepを実行")
            }
            
        } catch (e: Exception) {
            Log.e("CallNotificationReceiver", "CallKeep起動エラー", e)
        }
    }
} 