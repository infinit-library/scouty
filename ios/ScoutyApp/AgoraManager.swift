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
        
        // Create Agora engine
        agoraEngine = AgoraRtcEngineKit.sharedEngine(withAppId: appId, delegate: self)
        
        // Configure audio settings for voice calls
        agoraEngine?.setAudioProfile(.speechStandard)
        agoraEngine?.setAudioScenario(.gameStreaming)
        
        // Enable audio
        agoraEngine?.enableAudio()
        
        // Set audio volume for better voice quality
        agoraEngine?.setRecordingAudioFrameParameters(48000, channel: 1, mode: .readWrite, samplesPerCall: 960)
        agoraEngine?.setPlaybackAudioFrameParameters(48000, channel: 1, mode: .readWrite, samplesPerCall: 960)
        
        // Enable audio volume indication
        agoraEngine?.enableAudioVolumeIndication(200, smooth: 3, reportVad: true)
        
        // Configure audio session for voice calls
        configureAudioSessionForVoiceCalls()
        
        print("✅ [AgoraManager] Agora Engine initialized successfully")
        resolve(true)
    }
    
    private func configureAudioSessionForVoiceCalls() {
        print("🔧 [AgoraManager] Audio session configuration skipped - CallKit will handle audio session")
        
        // Check microphone permission first
        let audioSession = AVAudioSession.sharedInstance()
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
        
        // Ensure audio session is properly configured before joining
        configureAudioSessionForVoiceCalls()
        
        currentChannelName = channelName
        currentToken = token
        localUid = uid
        
        // Join the channel
        let result = engine.joinChannel(byToken: token, channelId: channelName, info: nil, uid: uid) { [weak self] channel, uid, elapsed in
            print("✅ [AgoraManager] Successfully joined channel: \(channel), UID: \(uid)")
            
            // Force enable local audio after join
            let enableResult = engine.enableLocalAudio(true)
            print("[Mic][AgoraManager] enableLocalAudio(true) result: \(enableResult == 0 ? "success" : "error code: \(enableResult)")")
            
            // Ensure local audio is not muted
            let muteResult = engine.muteLocalAudioStream(false)
            print("[Mic][AgoraManager] muteLocalAudioStream(false) result: \(muteResult == 0 ? "success" : "error code: \(muteResult)")")
            
            // Log mute state
            let isMuted = engine.isLocalAudioMuted()
            print("[Mic][AgoraManager] Local audio muted: \(isMuted)")
            
            // Double-check audio session state
            let audioSession = AVAudioSession.sharedInstance()
            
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
            reject("AGORA_ERROR", "Agora engine not initialized", nil)
            return
        }
        
        let result = engine.muteLocalAudioStream(muted)
        let isMuted = engine.isLocalAudioMuted()
        print("[Mic][AgoraManager] After muteLocalAudioStream(\(muted)), isLocalAudioMuted: \(isMuted)")
        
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
            reject("AGORA_ERROR", "Agora engine not initialized", nil)
            return
        }
        
        // Update audio session to support the requested speaker mode
        let audioSession = AVAudioSession.sharedInstance()
        do {
            if enabled {
                // Add .defaultToSpeaker when user explicitly enables speaker
                try audioSession.setCategory(.playAndRecord, 
                                           mode: .voiceChat, 
                                           options: [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker])
                print("✅ [AgoraManager] Audio session updated for speaker mode (enabled)")
            } else {
                // Remove .defaultToSpeaker when user disables speaker (back to earpiece)
                try audioSession.setCategory(.playAndRecord, 
                                           mode: .voiceChat, 
                                           options: [.allowBluetooth, .allowBluetoothA2DP])
                print("✅ [AgoraManager] Audio session updated for earpiece mode (disabled)")
            }
        } catch {
            print("❌ [AgoraManager] Failed to update audio session: \(error)")
        }
        
        let result = engine.setEnableSpeakerphone(enabled)
        
        if result == 0 {
            print("✅ [AgoraManager] Speakerphone setting applied successfully")
            
            // Notify AppDelegate that user has manually set speaker mode
            NotificationCenter.default.post(
                name: NSNotification.Name("UserManuallySetSpeakerMode"), 
                object: ["enabled": enabled]
            )
            
            resolve(true)
        } else {
            print("❌ [AgoraManager] Failed to set speakerphone, error code: \(result)")
            reject("AGORA_ERROR", "Failed to set speakerphone", NSError(domain: "AgoraManager", code: Int(result), userInfo: nil))
        }
    }
    
    @objc
    func destroyEngine(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        print("🗑️ [AgoraManager] Destroying Agora engine")
        
        AgoraRtcEngineKit.destroy()
        agoraEngine = nil
        currentChannelName = nil
        currentToken = nil
        
        print("✅ [AgoraManager] Agora engine destroyed successfully")
        resolve(true)
    }
}

// MARK: - AgoraRtcEngineDelegate
extension AgoraManager: AgoraRtcEngineDelegate {
    
    func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinChannel channel: String, withUid uid: UInt, elapsed: Int) {
        print("🎉 [AgoraManager] Local user joined channel: \(channel), UID: \(uid)")
        
        // Notify React Native
        DispatchQueue.main.async {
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
        
        // Notify React Native
        DispatchQueue.main.async {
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
        
        // Notify React Native
        DispatchQueue.main.async {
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
        print("🔥 [AgoraManager] Agora error occurred: \(error.rawValue)")
        print("❌ [AgoraManager] Agora error occurred: \(error.rawValue)")
        
        // Notify React Native
        DispatchQueue.main.async {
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