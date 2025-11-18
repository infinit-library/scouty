
import Foundation
import AgoraRtcKit
import AVFoundation

@objc(AgoraManager)
class AgoraManager: NSObject {
    
    private var agoraEngine: AgoraRtcEngineKit?
    private let appId = "b8550e39abd34b71aefef1f5e777ab5c" // Same as React Native
    private var currentChannelName: String?
    private var currentToken: String?
    private var localUid: UInt = 0
    
    @objc
    static func requiresMainQueueSetup() -> Bool { return true }
    
    @objc
    func initializeAgoraEngine(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🔧 [AgoraManager] Initializing Agora Engine")
        
        // Ensure we're on the main thread
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("AGORA_ERROR", "AgoraManager deallocated", nil)
                return
            }
            
            // Destroy any existing engine first
            if self.agoraEngine != nil {
                print("🔄 [AgoraManager] Destroying existing engine")
                AgoraRtcEngineKit.destroy()
                self.agoraEngine = nil
            }
            
            // Create Agora engine
            self.agoraEngine = AgoraRtcEngineKit.sharedEngine(withAppId: self.appId, delegate: self)
            
            // Add nil check immediately after creation
            guard let engine = self.agoraEngine else {
                print("❌ [AgoraManager] Failed to create Agora engine - engine is nil")
                reject("AGORA_ERROR", "Failed to create Agora engine", nil)
                return
            }
            
            // Validate engine is still valid before using
            let connectionState = engine.getConnectionState()
            print("🔍 [AgoraManager] Engine connection state: \(connectionState.rawValue)")
            
            // Configure audio settings for voice calls
            let profileResult = engine.setAudioProfile(.speechStandard)
            print(" [AgoraManager] setAudioProfile result: \(profileResult)")
            
            let scenarioResult = engine.setAudioScenario(.gameStreaming)
            print(" [AgoraManager] setAudioScenario result: \(scenarioResult)")
            
            // Enable audio - now using the unwrapped engine
            let enableResult = engine.enableAudio()
            print("🔊 [AgoraManager] enableAudio result: \(enableResult)")
            
            // Set audio volume for better voice quality
            let volumeResult = engine.enableAudioVolumeIndication(200, smooth: 3, reportVad: true)
            print("🔊 [AgoraManager] enableAudioVolumeIndication result: \(volumeResult)")
            
            // Configure audio session for voice calls
            self.configureAudioSessionForVoiceCalls()
            
            print("✅ [AgoraManager] Agora Engine initialized successfully")
            resolve(true)
        }
    }
    
    private func configureAudioSessionForVoiceCalls() {
        print("🔧 [AgoraManager] Configuring audio session for voice calls")
        let audioSession = AVAudioSession.sharedInstance()
        
        // Check microphone permission first
        switch audioSession.recordPermission {
        case .granted:
            print("✅ [AgoraManager] Microphone permission granted")
        case .denied:
            print("❌ [AgoraManager] Microphone permission denied")
            return
        case .undetermined:
            print("⚠️ [AgoraManager] Microphone permission undetermined, requesting...")
            audioSession.requestRecordPermission { granted in
                if granted {
                    print("✅ [AgoraManager] Microphone permission granted after request")
                } else {
                    print("❌ [AgoraManager] Microphone permission denied after request")
                }
            }
            return
        @unknown default:
            print("❓ [AgoraManager] Unknown microphone permission status")
            return
        }
        
        // Don't configure audio session here - let CallKit handle it
        // This prevents conflicts with CallKit's audio session management
        print("✅ [AgoraManager] Audio session configuration delegated to CallKit")
    }
    
    @objc
    func joinChannel(_ token: String, channelName: String, uid: UInt, resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("📞 [AgoraManager] Joining channel: [\(channelName)]")
        print("🔑 [AgoraManager] Using token: [\(token)]")
        print("🆔 [AgoraManager] Using uid: \(uid)")
        
        // Channel name validation
        if channelName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || channelName.count > 64 {
            print("❌ [AgoraManager] Invalid channel name: [\(channelName)]")
            reject("AGORA_ERROR", "Invalid channel name", nil)
            return
        }
        
        guard let engine = agoraEngine else {
            reject("AGORA_ERROR", "Agora engine not initialized", nil)
            return
        }
        
        // Don't configure audio session here - let CallKit handle it
        // configureAudioSessionForVoiceCalls()
        
        currentChannelName = channelName
        currentToken = token
        localUid = uid
        engine.setClientRole(.broadcaster)
        // Join the channel
        let result = engine.joinChannel(byToken: token, channelId: channelName, info: nil, uid: uid) { [weak self] channel, uid, elapsed in
            print("✅ [AgoraManager] Successfully joined channel: \(channel), UID: \(uid)")
            
            // Check if self and engine are still valid
            guard let self = self, let engine = self.agoraEngine else {
                print("❌ [AgoraManager] Self or engine deallocated during join callback")
                return
            }
            
            // Force enable local audio after join
            let enableResult = engine.enableLocalAudio(true)
            print("[Mic][AgoraManager] enableLocalAudio(true) result: \(enableResult == 0 ? "success" : "error code: \(enableResult)")")
            
            // Ensure local audio is not muted
            let muteResult = engine.muteLocalAudioStream(false)
            print("[Mic][AgoraManager] muteLocalAudioStream(false) result: \(muteResult == 0 ? "success" : "error code: \(muteResult)")")
            
            // Note: We can't directly check mute state, but we've explicitly set it to false
            print("[Mic][AgoraManager] Local audio explicitly unmuted")
            
            // Double-check audio session state
            let audioSession = AVAudioSession.sharedInstance()
            print("[Mic][AgoraManager] Audio session after join:")
            print("  Category: \(audioSession.category)")
            print("  Mode: \(audioSession.mode)")
            print("  Input Gain: \(audioSession.inputGain)")
            print("  Record Permission: \(audioSession.recordPermission)")
            
            // Notify React Native
            DispatchQueue.main.async {
                NotificationCenter.default.post(
                    name: NSNotification.Name("AgoraChannelJoined"),
                    object: [
                        "channelName": channelName,
                        "uid": uid,
                        "elapsed": elapsed
                    ]
                )
            }
            
            resolve([
                "channel": channel,
                "uid": uid,
                "elapsed": elapsed
            ])
        }
        
        if result != 0 {
            print("❌ [AgoraManager] Failed to join channel, error code: \(result)")
            reject("AGORA_ERROR", "Failed to join channel", NSError(domain: "AgoraManager", code: Int(result), userInfo: nil))
        }
    }
    
    @objc
    func leaveChannel(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("📵 [AgoraManager] Leaving channel")
        
        guard let engine = agoraEngine else {
            reject("AGORA_ERROR", "Agora engine not initialized", nil)
            return
        }
        
        let result = engine.leaveChannel { [weak self] stats in
            print("✅ [AgoraManager] Successfully left channel")
            
            // Check if self is still valid
            guard let self = self else {
                print("❌ [AgoraManager] Self deallocated during leave callback")
                return
            }
            
            // Notify React Native
            DispatchQueue.main.async {
                NotificationCenter.default.post(
                    name: NSNotification.Name("AgoraChannelLeft"),
                    object: [
                        "duration": stats.duration,
                        "txBytes": stats.txBytes,
                        "rxBytes": stats.rxBytes
                    ]
                )
            }
            
            resolve(true)
        }
        
        if result != 0 {
            print("❌ [AgoraManager] Failed to leave channel, error code: \(result)")
            reject("AGORA_ERROR", "Failed to leave channel", NSError(domain: "AgoraManager", code: Int(result), userInfo: nil))
        }
    }
    
    @objc
    func setMuted(_ muted: Bool, resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🔇 [AgoraManager] Setting muted: \(muted)")
        
        guard let engine = agoraEngine else {
            print("❌ [AgoraManager] Agora engine is nil when trying to set mute")
            reject("AGORA_ERROR", "Agora engine not initialized", nil)
            return
        }
        
        // Validate engine state
        guard engine.getConnectionState() != .disconnected else {
            print("❌ [AgoraManager] Engine is disconnected when trying to set mute")
            reject("AGORA_ERROR", "Engine is disconnected", nil)
            return
        }
        
        let result = engine.muteLocalAudioStream(muted)
        print("[Mic][AgoraManager] muteLocalAudioStream(\(muted)) result: \(result == 0 ? "success" : "error code: \(result)")")
        
        if result == 0 {
            print("✅ [AgoraManager] Mute setting applied successfully")
            resolve(true)
        } else {
            print("❌ [AgoraManager] Failed to set mute, error code: \(result)")
            reject("AGORA_ERROR", "Failed to set mute", NSError(domain: "AgoraManager", code: Int(result), userInfo: nil))
        }
    }
    
    @objc
    func setSpeakerphone(_ enabled: Bool, resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🔊 [AgoraManager] Setting speakerphone: \(enabled)")
        
        guard let engine = agoraEngine else {
            print("❌ [AgoraManager] Agora engine is nil when trying to set speakerphone")
            reject("AGORA_ERROR", "Agora engine not initialized", nil)
            return
        }
        
        // Validate engine state
        guard engine.getConnectionState() != .disconnected else {
            print("❌ [AgoraManager] Engine is disconnected when trying to set speakerphone")
            reject("AGORA_ERROR", "Engine is disconnected", nil)
            return
        }
        
        let result = engine.setEnableSpeakerphone(enabled)
        
        if result == 0 {
            print("✅ [AgoraManager] Speakerphone setting applied successfully")
            resolve(true)
        } else {
            print("❌ [AgoraManager] Failed to set speakerphone, error code: \(result)")
            reject("AGORA_ERROR", "Failed to set speakerphone", NSError(domain: "AgoraManager", code: Int(result), userInfo: nil))
        }
    }
    
    @objc
    func destroyEngine(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🗑️ [AgoraManager] Destroying Agora engine")
        
        // Leave channel first if we're in one
        if let engine = agoraEngine, currentChannelName != nil {
            print("📵 [AgoraManager] Leaving channel before destroying engine")
            engine.leaveChannel { [weak self] stats in
                print("✅ [AgoraManager] Left channel during cleanup")
                self?.performEngineDestruction(resolve: resolve, rejecter: reject)
            }
        } else {
            performEngineDestruction(resolve: resolve, rejecter: reject)
        }
    }
    
    private func performEngineDestruction(resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🗑️ [AgoraManager] Performing engine destruction")
        
        // Set delegate to nil first
        agoraEngine?.delegate = nil
        
        // Destroy the engine
        AgoraRtcEngineKit.destroy()
        
        // Clear all references
        agoraEngine = nil
        currentChannelName = nil
        currentToken = nil
        localUid = 0
        
        print("✅ [AgoraManager] Agora engine destroyed successfully")
        resolve(true)
    }
}

// MARK: - AgoraRtcEngineDelegate
extension AgoraManager: AgoraRtcEngineDelegate {
    
    func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinChannel channel: String, withUid uid: UInt, elapsed: Int) {
        print("🎉 [AgoraManager] Local user joined channel: \(channel), UID: \(uid)")
        
        // Ensure we're on the main thread for UI updates
        DispatchQueue.main.async { [weak self] in
            guard self != nil else {
                print("❌ [AgoraManager] Self deallocated during didJoinChannel delegate")
                return
            }
            
            NotificationCenter.default.post(
                name: NSNotification.Name("AgoraLocalUserJoined"),
                object: [
                    "channel": channel,
                    "uid": uid,
                    "elapsed": elapsed
                ]
            )
        }
    }
    
    func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinedOfUid uid: UInt, elapsed: Int) {
        print("👤 [AgoraManager] Remote user joined: UID \(uid)")
        
        // Ensure we're on the main thread for UI updates
        DispatchQueue.main.async { [weak self] in
            guard self != nil else {
                print("❌ [AgoraManager] Self deallocated during didJoinedOfUid delegate")
                return
            }
            
            NotificationCenter.default.post(
                name: NSNotification.Name("AgoraRemoteUserJoined"),
                object: [
                    "uid": uid,
                    "elapsed": elapsed
                ]
            )
        }
    }
    
    func rtcEngine(_ engine: AgoraRtcEngineKit, didOfflineOfUid uid: UInt, reason: AgoraUserOfflineReason) {
        print("👋 [AgoraManager] Remote user left: UID \(uid), reason: \(reason.rawValue)")
        
        // Ensure we're on the main thread for UI updates
        DispatchQueue.main.async { [weak self] in
            guard self != nil else {
                print("❌ [AgoraManager] Self deallocated during didOfflineOfUid delegate")
                return
            }
            
            NotificationCenter.default.post(
                name: NSNotification.Name("AgoraRemoteUserLeft"),
                object: [
                    "uid": uid,
                    "reason": reason.rawValue
                ]
            )
        }
    }
    
    func rtcEngine(_ engine: AgoraRtcEngineKit, didOccurError error: AgoraErrorCode) {
        print("❌asdas [AgoraManager] Agora error occurred: \(error.rawValue)")
        
        // Ensure we're on the main thread for UI updates
        DispatchQueue.main.async { [weak self] in
            guard self != nil else {
                print("❌ [AgoraManager] Self deallocated during didOccurError delegate")
                return
            }
            
            NotificationCenter.default.post(
                name: NSNotification.Name("AgoraError"),
                object: [
                    "errorCode": error.rawValue,
                    "errorDescription": "Agora error occurred"
                ]
            )
        }
    }
    
    func rtcEngine(_ engine: AgoraRtcEngineKit, audioVolumeIndication speakers: [AgoraRtcAudioVolumeInfo], totalVolume: Int) {
        print("[Mic][AgoraManager] audioVolumeIndication delegate called")
        // Log audio volume indication for mic and remote users
        for speaker in speakers {
            if speaker.uid == 0 {
                print("[Mic][AgoraManager] Local mic volume: \(speaker.volume), vad: \(speaker.vad)")
            } else {
                print("[Mic][AgoraManager] Remote uid: \(speaker.uid), volume: \(speaker.volume), vad: \(speaker.vad)")
            }
        }
        print("[Mic][AgoraManager] Total volume: \(totalVolume)")
    }
} 
