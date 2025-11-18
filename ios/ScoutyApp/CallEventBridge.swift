import Foundation
import React

@objc(CallEventBridge)
class CallEventBridge: RCTEventEmitter {
    override static func requiresMainQueueSetup() -> Bool {
        return true
    }

    override func supportedEvents() -> [String]! {
        return [
            "CallKitCallAnswered",
            "CallKitCallEnded",
            "CallKitCallRejected",
            "CallKitIncomingCall",
            "CallKitMuteChanged",
            "VoIPTokenUpdated",
            "ShowCustomCallScreen",
            "ShowCustomCallScreenAfterCallKitDismissed"
        ]
    }

    override init() {
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(handleCallKitCallAnswered(_:)), name: NSNotification.Name("CallKitCallAnswered"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleCallKitCallEnded(_:)), name: NSNotification.Name("CallKitCallEnded"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleCallKitCallRejected(_:)), name: NSNotification.Name("CallKitCallRejected"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleCallKitIncomingCall(_:)), name: NSNotification.Name("CallKitIncomingCall"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleCallKitMuteChanged(_:)), name: NSNotification.Name("CallKitMuteChanged"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleVoIPTokenUpdated(_:)), name: NSNotification.Name("VoIPTokenUpdated"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleShowCustomCallScreen(_:)), name: NSNotification.Name("ShowCustomCallScreen"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleShowCustomCallScreenAfterCallKitDismissed(_:)), name: NSNotification.Name("ShowCustomCallScreenAfterCallKitDismissed"), object: nil)
    }

    @objc private func handleCallKitCallAnswered(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "CallKitCallAnswered", body: data)
        }
    }

    @objc private func handleCallKitCallEnded(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "CallKitCallEnded", body: data)
        }
    }
    
    @objc private func handleCallKitCallRejected(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "CallKitCallRejected", body: data)
        }
    }
    
    @objc private func handleCallKitIncomingCall(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "CallKitIncomingCall", body: data)
        }
    }
    
    @objc private func handleCallKitMuteChanged(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "CallKitMuteChanged", body: data)
        }
    }
    
    @objc private func handleVoIPTokenUpdated(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "VoIPTokenUpdated", body: data)
        }
    }

    @objc private func handleShowCustomCallScreen(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "ShowCustomCallScreen", body: data)
        }
    }

    @objc private func handleShowCustomCallScreenAfterCallKitDismissed(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "ShowCustomCallScreenAfterCallKitDismissed", body: data)
        }
    }
    
    // MARK: - React Native Bridge Methods
    
    @objc func getPendingCallEvent(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        if let data = UserDefaults.standard.object(forKey: "pendingCallEvent") as? [String: Any] {
            resolve(data)
        } else {
            resolve(nil)
        }
    }
    
    @objc func getLatestVoipData(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        if let data = UserDefaults.standard.object(forKey: "latestVoipData") as? [String: Any] {
            resolve(data)
        } else {
            resolve(nil)
        }
    }
    
    @objc func savePendingCallDataToFile(_ callData: NSDictionary) {
        // Implementation for saving call data to file
        print("📁 [CallEventBridge] Saving call data to file: \(callData)")
    }
    
    @objc func getPendingCallDataFromFile(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        // Implementation for reading call data from file
        resolve(nil)
    }
    
    @objc func clearPendingCallDataFile() {
        // Implementation for clearing call data file
        print("🗑️ [CallEventBridge] Clearing pending call data file")
    }
} 