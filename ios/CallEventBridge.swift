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
            "EndCustomCallScreen",
            "ShowCustomCallScreenAfterCallKitDismissed"
        ]
    }

    override init() {
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(handleCallKitCallAnswered(_:)), name: NSNotification.Name("CallKitCallAnswered"), object: nil)
        // ... add other observers as needed
        NotificationCenter.default.addObserver(self, selector: #selector(handleShowCustomCallScreen(_:)), name: NSNotification.Name("ShowCustomCallScreen"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleEndCustomCallScreen(_:)), name: NSNotification.Name("EndCustomCallScreen"), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(handleShowCustomCallScreenAfterCallKitDismissed(_:)), name: NSNotification.Name("ShowCustomCallScreenAfterCallKitDismissed"), object: nil)
    }

    @objc private func handleCallKitCallAnswered(_ notification: Notification) {
        print("📞 [CallEventBridge] CallKitCallAnswered notification received")
        if let data = notification.object as? [String: Any] {
            print("📞 [CallEventBridge] Call data: \(data)")
            sendEvent(withName: "CallKitCallAnswered", body: data)
            print("✅ [CallEventBridge] CallKitCallAnswered event sent to React Native")
        } else {
            print("❌ [CallEventBridge] Invalid call data in CallKitCallAnswered notification")
        }
    }
    @objc private func handleShowCustomCallScreenAfterCallKitDismissed(_ notification: Notification) {
        print("📱 [CallEventBridge] ShowCustomCallScreenAfterCallKitDismissed notification received")
        if let data = notification.object as? [String: Any] {
            print("📱 [CallEventBridge] Call data: \(data)")
            sendEvent(withName: "ShowCustomCallScreenAfterCallKitDismissed", body: data)
            print("✅ [CallEventBridge] ShowCustomCallScreenAfterCallKitDismissed event sent to React Native")
        } else {
            print("❌ [CallEventBridge] Invalid call data in ShowCustomCallScreenAfterCallKitDismissed notification")
        }
    }

    @objc private func handleShowCustomCallScreen(_ notification: Notification) {
        if let data = notification.object as? [String: Any] {
            sendEvent(withName: "ShowCustomCallScreen", body: data)
        }
    }

    @objc private func handleEndCustomCallScreen(_ notification: Notification) {
        sendEvent(withName: "EndCustomCallScreen", body: nil)
    }

    // --- FILE-BASED PERSISTENCE METHODS ---
    @objc(savePendingCallDataToFile:)
    func savePendingCallDataToFile(_ callData: NSDictionary) {
        let fileURL = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("pending_call_data.json")
        if let data = try? JSONSerialization.data(withJSONObject: callData, options: []) {
            try? data.write(to: fileURL)
        }
    }

    @objc(getPendingCallDataFromFile:rejecter:)
    func getPendingCallDataFromFile(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        let fileURL = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("pending_call_data.json")
        if let data = try? Data(contentsOf: fileURL),
           let json = try? JSONSerialization.jsonObject(with: data, options: []) as? [String: Any] {
            resolve(json)
        } else {
            resolve(nil)
        }
    }

    @objc(clearPendingCallDataFile)
    func clearPendingCallDataFile() {
        let fileURL = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("pending_call_data.json")
        
        if FileManager.default.fileExists(atPath: fileURL.path) {
            do {
                try FileManager.default.removeItem(at: fileURL)
                print("🗂️ [CallEventBridge] Pending call data file removed successfully")
            } catch {
                print("❌ [CallEventBridge] Failed to remove pending call data file: \(error)")
            }
        } else {
            print("ℹ️ [CallEventBridge] No pending call data file to remove")
        }
    }

    // ... other handlers
} 
