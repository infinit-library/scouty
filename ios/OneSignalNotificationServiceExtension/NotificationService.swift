//
//  NotificationService.swift
//  OneSignalNotificationServiceExtension
//
//  Created by MAC on 16/05/2025.
//

import UserNotifications
import CallKit
import AVFoundation

class NotificationService: UNNotificationServiceExtension {

    var contentHandler: ((UNNotificationContent) -> Void)?
    var bestAttemptContent: UNMutableNotificationContent?

    override func didReceive(_ request: UNNotificationRequest, withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void) {
        self.contentHandler = contentHandler
        bestAttemptContent = (request.content.mutableCopy() as? UNMutableNotificationContent)
        
        if let bestAttemptContent = bestAttemptContent {
            // 通話通知の場合はCallKitを起動（VoIP通知とフォールバック通知の両方を処理）
            if let userInfo = request.content.userInfo as? [String: Any],
               let additionalData = userInfo["custom"] as? [String: Any],
               let data = additionalData["a"] as? [String: Any] {
                
                let isCall = data["isCall"] as? Bool ?? false
                let type = data["type"] as? String ?? ""
                
                if isCall || type == "call_fallback" || type == "call" {
                    print("📞 [NotificationService] 通話通知を受信 - CallKitを起動")
                    
                    // CallKitを使用してネイティブ着信画面を表示
                    let callerName = (data["data"] as? [String: Any])?["callerName"] as? String ?? "NotificationSwift"
                    let callerId = data["user_id"] as? String ?? ""
                    
                    self.displayIncomingCallFromExtension(callerName: callerName, callerId: callerId)
                    
                    // 通知内容を通話用に修正
                    bestAttemptContent.title = "📞 着信"
                    bestAttemptContent.body = "\(callerName)から着信中..."
                    bestAttemptContent.sound = UNNotificationSound(named: UNNotificationSoundName("ringtone.mp3"))
                    bestAttemptContent.categoryIdentifier = "CALL_CATEGORY"
                } else {
                    // 通常の通知処理
                    bestAttemptContent.title = "\(bestAttemptContent.title)"
                }
            } else {
                // 通常の通知処理
                bestAttemptContent.title = "\(bestAttemptContent.title)"
            }
            
            contentHandler(bestAttemptContent)
        }
    }
    
    private func displayIncomingCallFromExtension(callerName: String, callerId: String) {
        #if os(iOS)
        let config = CXProviderConfiguration(localizedName: "Scouty")
        config.maximumCallGroups = 1
        config.maximumCallsPerCallGroup = 1
        config.supportsVideo = false
        config.supportedHandleTypes = [.generic]
        
        if let ringtoneURL = Bundle.main.url(forResource: "ringtone", withExtension: "mp3") {
            config.ringtoneSound = "ringtone.mp3"
        }
        
        let provider = CXProvider(configuration: config)
        
        let callUUID = UUID()
        let handle = CXHandle(type: .generic, value: callerId)
        let callUpdate = CXCallUpdate()
        
        callUpdate.remoteHandle = handle
        callUpdate.localizedCallerName = callerName
        callUpdate.hasVideo = false
        
        provider.reportNewIncomingCall(with: callUUID, update: callUpdate) { error in
            if let error = error {
                print("❌ [NotificationService] CallKit着信エラー: \(error)")
            } else {
                print("✅ [NotificationService] CallKit着信表示成功")
            }
        }
        #endif
    }
    
    override func serviceExtensionTimeWillExpire() {
        // Called just before the extension will be terminated by the system.
        // Use this as an opportunity to deliver your "best attempt" at modified content, otherwise the original push payload will be used.
        if let contentHandler = contentHandler, let bestAttemptContent = bestAttemptContent {
            contentHandler(bestAttemptContent)
        }
    }
}