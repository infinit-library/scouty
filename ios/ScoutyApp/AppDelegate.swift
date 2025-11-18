import UIKit
import React
import React_RCTAppDelegate
import CallKit
import PushKit
import AVFoundation
import UserNotifications
import AgoraRtcKit

@main
class AppDelegate: RCTAppDelegate {
  
  private var callKitProvider: CXProvider?
  private var callKitCallController: CXCallController?
  private var voipRegistry: PKPushRegistry?
  
  private var currentCallUUID: UUID?
  private var currentCallData: [String: Any]?
  
  private var agoraManager: AgoraManager?
  private var userManuallySetSpeakerMode: Bool = false // Track if user manually changed speaker mode
  private var isCallEnding = false
  private var callWasAnswered: Bool = false
  private var previousSpeakerState: Bool = false // Track previous speaker state for comparison
  
  // Add this property to AppDelegate
  private var shouldDismissCallKitOnActive = false
  
  override func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey : Any]? = nil) -> Bool {
    self.moduleName = "ScoutyApp"

    self.initialProps = [:]

    setupCallKit()
    // 
    setupVoIPPush()
    
    setupAgoraManager()
    setupPushNotifications(application)
    if let token = UserDefaults.standard.string(forKey: "token") {
        print("tokenasdasasdasdaasdas: \(token)")
        CallSocketManager.shared.connect(withToken: token)
    }
    
    DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
      self.sendExistingVoIPTokenOnce()
    }

    // Deliver pending call data to JS if present (for custom UI)
    // DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
    //   self.deliverPendingCallDataToJSIfNeeded()
    // }

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
  
  override func applicationWillEnterForeground(_ application: UIApplication) {
    
    let isInActiveCall = UserDefaults.standard.bool(forKey: "isInActiveCall")
    if isInActiveCall || currentCallUUID != nil {
      if let callUUID = currentCallUUID {
        let callUpdate = CXCallUpdate()
        callKitProvider?.reportCall(with: callUUID, updated: callUpdate)
      }
      return
    }
    
    if currentCallUUID != nil {
      if let callUUID = currentCallUUID {
        callKitProvider?.reportCall(with: callUUID, updated: CXCallUpdate())
      }
    }
  }
  

  
  override func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey : Any] = [:]) -> Bool {
    let isInActiveCall = UserDefaults.standard.bool(forKey: "isInActiveCall")
    if isInActiveCall || currentCallUUID != nil {
      return false
    }
    
    if currentCallUUID != nil {
      return false
    }
    
    return super.application(app, open: url, options: options)
  }
  
  // Add this method to handle the unrecognized selector
  override func applicationDidBecomeActive(_ application: UIApplication) {
    let isInActiveCall = UserDefaults.standard.bool(forKey: "isInActiveCall")
    if isInActiveCall || currentCallUUID != nil {
      if let callUUID = currentCallUUID {
        let callUpdate = CXCallUpdate()
        callKitProvider?.reportCall(with: callUUID, updated: callUpdate)
        print("✅ [AppDelegate] CallKit call reported as connected and active on app become active")
      }
      
      // if let pendingCallData = UserDefaults.standard.object(forKey: "pendingAgoraCallData") as? [String: Any] {
      //   startAgoraCall(with: pendingCallData)
      //   UserDefaults.standard.removeObject(forKey: "pendingAgoraCallData")
      //   UserDefaults.standard.synchronize()
      // }
      
      // Check for pending call event and deliver it now
      if let pending = UserDefaults.standard.object(forKey: "pendingCallEvent") as? [String: Any] {
        NotificationCenter.default.post(name: NSNotification.Name("CallKitCallAnswered"), object: pending)
        UserDefaults.standard.removeObject(forKey: "pendingCallEvent")
        UserDefaults.standard.synchronize()
      }

      if shouldDismissCallKitOnActive {
          shouldDismissCallKitOnActive = false
      
          self.endCall()
      }
      return
    }
    
    // Check if there's an active call and ensure CallKit stays in foreground
    if currentCallUUID != nil {
      print("📞 [AppDelegate] Active call detected on app become active, ensuring CallKit stays in foreground")
      
      // Report call as connected to keep CallKit visible
      if let callUUID = currentCallUUID {
        callKitProvider?.reportCall(with: callUUID, updated: CXCallUpdate())
        print("✅ [AppDelegate] CallKit call reported as connected on app become active")
      }
    }
    
    // Don't call super since RCTAppDelegate doesn't have this method
  }

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }

  private func setupCallKit() {
    let configuration = CXProviderConfiguration()
    configuration.supportsVideo = false
    configuration.maximumCallsPerCallGroup = 1
    configuration.maximumCallGroups = 1
    configuration.supportedHandleTypes = [.generic]
    
    if Bundle.main.url(forResource: "ringtone", withExtension: "mp3") != nil {
      configuration.ringtoneSound = "ringtone.mp3"
    }
    
    callKitProvider = CXProvider(configuration: configuration)
    callKitProvider?.setDelegate(self, queue: nil)
    callKitCallController = CXCallController()
    
    // print("✅ [AppDelegate] CallKit設定完了")
  }
  
  private func setupVoIPPush() {
    voipRegistry = PKPushRegistry(queue: DispatchQueue.main)
    voipRegistry?.delegate = self
    voipRegistry?.desiredPushTypes = [.voIP]
    
  }
  
  private func setupAgoraManager() {
    agoraManager = AgoraManager()
    // print("✅ [AppDelegate] Agora通話管理設定完了")
  }

  func displayIncomingCall(callerName: String, callerId: String, callData: [String: Any]) {
    print("displayIncomingCall called: \(callData)")
    
    // Validate inputs
    guard !callerName.isEmpty else {
        print("❌ [AppDelegate] Empty caller name")
        return
    }
    
    guard !callerId.isEmpty else {
        print("❌ [AppDelegate] Empty caller ID")
        return
    }
    
    // SIMPLIFIED: Clear any existing call first
    if currentCallUUID != nil {
        print("⚠️ [AppDelegate] Clearing existing call")
        currentCallUUID = nil
        currentCallData = nil
    }
    
    // Create call data
    var safeCallData = callData
    safeCallData["callerName"] = callerName
    safeCallData["callerId"] = callerId
    
    let callUUID = UUID()
    currentCallUUID = callUUID
    currentCallData = safeCallData
    
    // Ensure CallKit provider is available
    guard let callKitProvider = callKitProvider else {
        print("❌ [AppDelegate] CallKit provider not initialized")
        return
    }
    
    let handle = CXHandle(type: .generic, value: callerId)
    let callUpdate = CXCallUpdate()
    callUpdate.remoteHandle = handle
    callUpdate.localizedCallerName = callerName
    callUpdate.hasVideo = false
    
    print("📞 [AppDelegate] Reporting call to CallKit: \(callerName)")
    
    callKitProvider.reportNewIncomingCall(with: callUUID, update: callUpdate) { [weak self] error in
        guard let self = self else {
            print("❌ [AppDelegate] Self deallocated during CallKit report")
            return
        }
        
        if let error = error {
            print("❌ [AppDelegate] CallKit error: \(error)")
            self.currentCallUUID = nil
            self.currentCallData = nil
            return
        } else {
            print("✅ [AppDelegate] CallKit call reported successfully")
            
            // Start Agora call after CallKit success
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                self.startAgoraCall(with: safeCallData)
            }
            
            // Notify React Native
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                NotificationCenter.default.post(name: NSNotification.Name("CallKitIncomingCall"), object: safeCallData)
            }
        }
    }
  }
  
  func endCall() {
    print("endCall called")
    
    // Reset the manual speaker mode flag when call ends
    userManuallySetSpeakerMode = false
    print("🔊 [AppDelegate] Reset manual speaker mode flag on call end")
    
    guard let callUUID = currentCallUUID else {
        print("No current call UUID, nothing to end")
        return
    }

    // Check if the call is still active in CallKit
    if let callController = callKitCallController {
        let activeCalls = callController.callObserver.calls
        for call in activeCalls {
            print("CallKit call: uuid=\(call.uuid), hasConnected=\(call.hasConnected), hasEnded=\(call.hasEnded)")
        }
        let isActive = activeCalls.contains { $0.uuid == callUUID && !$0.hasEnded }
        print("Active CallKit calls: \(activeCalls.map { $0.uuid })")
        if !isActive {
            print("No active call with UUID \(callUUID) to end. Skipping endCall().")
            return
        }
    }

    print("callUUID: \(callUUID)")
    let endCallAction = CXEndCallAction(call: callUUID)
    let transaction = CXTransaction(action: endCallAction)
    
    callKitCallController?.request(transaction) { [weak self] error in
        guard let self = self else {
            print("❌ [AppDelegate] Self deallocated during endCall")
            return
        }
        
        if let error = error {
            if (error as NSError).code == 4 {
                print("Call already ended or in invalid state, forcing CallKit UI to dismiss.")
                // Fallback: force end CallKit UI
                self.callKitProvider?.reportCall(with: callUUID, endedAt: Date(), reason: .remoteEnded)
                self.currentCallUUID = nil
            } else {
                print("❌ [AppDelegate] 通話終了エラー: \(error)")
            }
        } else {
            print("✅ [AppDelegate] 通話終了成功")
            self.currentCallUUID = nil // Clear after successful end
        }
        
        // 🔥 FIXED: Add delay before notifying JS to ensure audio session is properly cleaned up
       
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            // Only notify JS to show custom UI when app is in foreground
            if UIApplication.shared.applicationState == .active {
                NotificationCenter.default.post(name: NSNotification.Name("ShowCustomCallScreenAfterCallKitDismissed"), object: self.currentCallData)
            }
        }
    }
}
  
  private func setupPushNotifications(_ application: UIApplication) {
    UNUserNotificationCenter.current().delegate = self
    
    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
      if let error = error {
        // print("❌ [AppDelegate] プッシュ通知許可エラー: \(error)")
      } else {
        // print("✅ [AppDelegate] プッシュ通知許可結果: \(granted)")
        
        if granted {
          DispatchQueue.main.async {
            application.registerForRemoteNotifications()
          }
        }
      }
    }
  }
  
  override func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    let tokenParts = deviceToken.map { data in String(format: "%02.2hhx", data) }
    let token = tokenParts.joined()
    // print("✅ [AppDelegate] APNs Device Token: \(token)")
    
    DispatchQueue.main.async {
      NotificationCenter.default.post(name: NSNotification.Name("APNsTokenUpdated"), object: ["token": token])
    }
  }
  
  override func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
      // print("❌ [AppDelegate] APNs登録失敗: \(error)")
  }
  
  private func sendExistingVoIPTokenOnce() {
    var storedToken: String?
    
    storedToken = UserDefaults.standard.string(forKey: "@voip_token")
    
    if storedToken == nil {
      storedToken = UserDefaults.standard.string(forKey: "voip_device_token")
      
      if let token = storedToken {
        UserDefaults.standard.set(token, forKey: "token")
        UserDefaults.standard.synchronize()
        // print("🔄 [AppDelegate] VoIP Tokenを新しいキーに移行: \(token.prefix(10))...")
      }
    }
    
    if let token = storedToken {
      
      if let bridge = RCTBridge.current() {
        bridge.enqueueJSCall("RCTDeviceEventEmitter", method: "emit", args: [
          "VoIPTokenUpdated",
          ["voipToken": token]
        ], completion: nil)
      } else {
        // print("❌ [AppDelegate] RCTBridge取得失敗")
      }
    } else {
      // print("ℹ️ [AppDelegate] 保存されたVoIP Tokenがありません（@voip_token, voip_device_tokenの両方で確認済み）")
    }
  }

  override init() {
    super.init()
    print("AppDelegate init, adding observer for CallKitForceEndCall")
    
    // Add observers with weak self to prevent retain cycles
    NotificationCenter.default.addObserver(
        self, 
        selector: #selector(forceEndCallNotification), 
        name: NSNotification.Name("CallKitForceEndCall"), 
        object: nil
    )
    NotificationCenter.default.addObserver(
        self, 
        selector: #selector(handleSpeakerModeChange), 
        name: NSNotification.Name("CallKitSpeakerModeChange"), 
        object: nil
    )
    NotificationCenter.default.addObserver(
        self, 
        selector: #selector(handleUserManuallySetSpeakerMode), 
        name: NSNotification.Name("UserManuallySetSpeakerMode"), 
        object: nil
    )
    NotificationCenter.default.addObserver(
        self,
        selector: #selector(audioRouteChanged),
        name: AVAudioSession.routeChangeNotification,
        object: nil
    )
  }
  
  deinit {
    print("AppDelegate deinit, removing observers")
    NotificationCenter.default.removeObserver(self)
  }

  @objc func forceEndCallNotification() {
    print("forceEndCallNotification received, calling endCall()")
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
        guard let self = self else {
            print("❌ [AppDelegate] Self deallocated during forceEndCallNotification")
            return
        }
        self.endCall()
    }
  }
  
  @objc func handleSpeakerModeChange(_ notification: Notification) {
    guard let userInfo = notification.object as? [String: Any],
          let enabled = userInfo["enabled"] as? Bool else {
        print("❌ [AppDelegate] Invalid speaker mode change notification data")
        return
    }
      setSpeakerMode(enabled)
  }
  
  @objc func handleUserManuallySetSpeakerMode(_ notification: Notification) {
    guard let userInfo = notification.object as? [String: Any],
          let enabled = userInfo["enabled"] as? Bool else {
        print("❌ [AppDelegate] Invalid user manual speaker mode notification data")
        return
    }
    
    // Mark that user has manually set speaker mode
    userManuallySetSpeakerMode = true
    print("🔊 [AppDelegate] User manually set speaker mode via AgoraManager: \(enabled)")
  }
  
  // Method to handle speaker mode changes from React Native
  @objc func setSpeakerMode(_ enabled: Bool) {
    print("🔊 [AppDelegate] Speaker mode change requested: \(enabled)")
    
    guard let agoraManager = agoraManager else {
        print("❌ [AppDelegate] AgoraManager not available for speaker mode change")
        return
    }
    
    // Mark that user has manually set speaker mode
    userManuallySetSpeakerMode = true
    print("🔊 [AppDelegate] User manually set speaker mode to: \(enabled)")
    
    // Update audio session to support the requested speaker mode
    let audioSession = AVAudioSession.sharedInstance()
    do {
        if enabled {
            // Add .defaultToSpeaker when user explicitly enables speaker
            try audioSession.setCategory(.playAndRecord, 
                                       mode: .voiceChat, 
                                       options: [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker])
            print("✅ [AppDelegate] Audio session updated for speaker mode (enabled)")
        } else {
            // Remove .defaultToSpeaker when user disables speaker (back to earpiece)
            try audioSession.setCategory(.playAndRecord, 
                                       mode: .voiceChat, 
                                       options: [.allowBluetooth, .allowBluetoothA2DP])
            print("✅ [AppDelegate] Audio session updated for earpiece mode (disabled)")
        }
        
        // Force the audio session to update the route
        try audioSession.setActive(true, options: [])
        print("✅ [AppDelegate] Audio session activated with new route")
        
    } catch {
        print("❌ [AppDelegate] Failed to update audio session: \(error)")
    }
    
    agoraManager.setSpeakerphone(enabled) { result in
        print("✅ [AppDelegate] Speaker mode set successfully: \(enabled)")
        
        // Update the tracked speaker state
        let currentRoute = audioSession.currentRoute
        let isSpeakerActive = currentRoute.outputs.contains { $0.portType == .builtInSpeaker }
        self.previousSpeakerState = isSpeakerActive
        print("🔊 [AppDelegate] Updated tracked speaker state: \(isSpeakerActive)")
        
    } rejecter: { error, message, errorInfo in
        print("❌ [AppDelegate] Speaker mode setting failed: \(message ?? "Unknown error")")
    }
  }

  private func configureAudioSessionForCall() {
    print("🔧 [AppDelegate] Configuring audio session for voice call")
    let audioSession = AVAudioSession.sharedInstance()
    
    do {
        // Set category for voice calls with proper options - REMOVED .defaultToSpeaker to prevent initial loud speaker
        try audioSession.setCategory(.playAndRecord, 
                                   mode: .voiceChat, 
                                   options: [.allowBluetooth, .allowBluetoothA2DP])
        
        // Set preferred sample rate and buffer duration
        try audioSession.setPreferredSampleRate(48000.0)
        try audioSession.setPreferredIOBufferDuration(0.005)
        
        // DO NOT call setActive(true) here - CallKit will handle this

    } catch {
        print("❌ [AppDelegate] Audio session configuration failed: \(error)")
    }
  }
  // Clean up audio session after call ends
  private func cleanupAudioSession() {
    print("🧹 [AppDelegate] Cleaning up audio session")
    
    let audioSession = AVAudioSession.sharedInstance()
    
    do {
      // Set a flag to indicate we're transitioning to custom UI
      UserDefaults.standard.set(true, forKey: "audioSessionTransitioning")
      UserDefaults.standard.synchronize()
      
      // Deactivate the audio session
      try audioSession.setActive(false, options: .notifyOthersOnDeactivation)
      print("✅ [AppDelegate] Audio session deactivated successfully")
      
      // Reset the transition flag after a delay
      DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
        UserDefaults.standard.set(false, forKey: "audioSessionTransitioning")
        UserDefaults.standard.synchronize()
        print("✅ [AppDelegate] Audio session transition flag cleared")
      }
      
    } catch {
      print("❌ [AppDelegate] Audio session cleanup failed: \(error)")
    }
  }

  // Place these inside the class, after other methods

  @objc func getPendingCallData(_ resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
      if let data = UserDefaults.standard.object(forKey: "pendingAgoraCallData") as? [String: Any] {
          resolve(data)
      } else {
          resolve(nil)
      }
  }
}

// MARK: - UNUserNotificationCenterDelegate
extension AppDelegate: UNUserNotificationCenterDelegate {
  func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
    // print("📨 [AppDelegate] フォアグラウンド通知受信: \(notification.request.content.userInfo)")
    completionHandler([.banner, .sound, .badge])
  }

  func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
    // print("👆 [AppDelegate] 通知タップ: \(response.notification.request.content.userInfo)")
    completionHandler()
  }
}

// MARK: - CXProviderDelegate
extension AppDelegate: CXProviderDelegate {
  func providerDidReset(_ provider: CXProvider) {
    // print("🔄 [AppDelegate] CallKit Provider Reset")
  }
  
  func provider(_ provider: CXProvider, perform action: CXAnswerCallAction) {
    print("📞 [AppDelegate] 通話応答")
    callWasAnswered = true
    
    // Agora通話を開始
    if let callData = currentCallData {
        var responseData = callData
        responseData["action"] = "answer"
        
        // Emit call:accepted via socket
        if let receiverId = callData["callerId"] as? String, // or use the correct field for receiver
           let channelName = callData["channelName"] as? String {
            print("🔧 [AppDelegate] 通話応答: \(receiverId), \(channelName)")
            CallSocketManager.shared.emitCallAccepted(receiverId: receiverId, channelName: channelName)
        }
        
        // 🔥 CRITICAL: Set active call flag BEFORE starting Agora call
        UserDefaults.standard.set(true, forKey: "isInActiveCall")
        UserDefaults.standard.synchronize()
        
        // 🔥 IMPORTANT: Report call as connected immediately to keep CallKit in foreground
        if let callUUID = currentCallUUID {
            let callUpdate = CXCallUpdate()
            callKitProvider?.reportCall(with: callUUID, updated: callUpdate)
            print("✅ [AppDelegate] CallKit call reported as connected and active")
        }
        
        UserDefaults.standard.set(true, forKey: "isInActiveCall")
        UserDefaults.standard.synchronize()
        
        UserDefaults.standard.set(callData, forKey: "pendingAgoraCallData")
        UserDefaults.standard.set(responseData, forKey: "pendingCallEvent")
        UserDefaults.standard.synchronize()
        let isAppActive = UIApplication.shared.applicationState == .active
        let isProtectedDataAvailable = UIApplication.shared.isProtectedDataAvailable
        CallEventBridge().savePendingCallDataToFile(callData as NSDictionary)
        NotificationCenter.default.post(name: NSNotification.Name("CallKitCallAnswered"), object: callData)
        if isAppActive  {
            NotificationCenter.default.post(name: NSNotification.Name("ShowCustomCallScreenAfterCallKitDismissed"), object: callData)
            
            // 🔥 FIXED: Add proper delay and audio session cleanup for custom UI transition
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
                guard let self = self else { return }
                
                // Clean up CallKit audio session before ending call
                self.cleanupAudioSession()
                
                // Small delay to ensure audio session cleanup is complete
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                    UserDefaults.standard.set(callData, forKey: "pendingAgoraCallData")
                    self.endCall()
                }
            }
        } else {
            // endAgoraCall()
            self.shouldDismissCallKitOnActive = true
        }
    }
    action.fulfill()
  }
  
  func provider(_ provider: CXProvider, perform action: CXEndCallAction) {
    // print("📵 [AppDelegate] 通話終了")
    if let callData = currentCallData,
       let receiverId = callData["callerId"] as? String, // or the correct field for the other user
       let channelName = callData["channelName"] as? String {
        if !CallSocketManager.shared.isConnected {
            if let token = UserDefaults.standard.string(forKey: "token") {
                CallSocketManager.shared.connect(withToken: token)
            }
        }
        if callWasAnswered {
            CallSocketManager.shared.emitCallEnded(receiverId: receiverId, channelName: channelName, duration: 0)
        } else {
            CallSocketManager.shared.emitCallRejected(receiverId: receiverId, channelName: channelName)
        }
    }
    endAgoraCall()
    if let callData = currentCallData {
      var responseData = callData
      responseData["action"] = "end"
      DispatchQueue.main.async {
        NotificationCenter.default.post(name: NSNotification.Name("CallKitCallEnded"), object: responseData)
      }
    }
    
    // 🔥 CRITICAL: Clear the active call flag when call ends
    UserDefaults.standard.set(false, forKey: "isInActiveCall")
    UserDefaults.standard.synchronize()
    
    // 🧹 Clean up pending call data
    UserDefaults.standard.removeObject(forKey: "pendingAgoraCallData")
    UserDefaults.standard.removeObject(forKey: "pendingCallEvent")
    UserDefaults.standard.synchronize()
    
    // 🗂️ Clean up pending call data file
    CallEventBridge().clearPendingCallDataFile()
    
    print("🧹 [AppDelegate] Pending call data cleaned up on call end")
    
    currentCallUUID = nil
    currentCallData = nil
    callWasAnswered = false // Reset for next call
    action.fulfill()
  }
  
  // 通話拒否処理を追加
  func provider(_ provider: CXProvider, perform action: CXSetHeldCallAction) {
    // print("🚫 [AppDelegate] 通話保留/拒否")
    
    // 通話拒否の場合はReact Nativeに通知
    if let callData = currentCallData {
       if let receiverId = callData["callerId"] as? String,
         let channelName = callData["channelName"] as? String {
        CallSocketManager.shared.emitCallRejected(receiverId: receiverId, channelName: channelName)
      }
      var responseData = callData
      responseData["action"] = "reject"
      responseData["isHeld"] = action.isOnHold
      DispatchQueue.main.async {
        NotificationCenter.default.post(name: NSNotification.Name("CallKitCallRejected"), object: responseData)
      }
    }
    
    // 🧹 Clean up pending call data on rejection
    UserDefaults.standard.removeObject(forKey: "pendingAgoraCallData")
    UserDefaults.standard.removeObject(forKey: "pendingCallEvent")
    UserDefaults.standard.synchronize()
    
    // 🗂️ Clean up pending call data file
    CallEventBridge().clearPendingCallDataFile()
    
    print("🧹 [AppDelegate] Pending call data cleaned up on call rejection")
    
    action.fulfill()
  }
  
  // Speaker mode handling
  func provider(_ provider: CXProvider, perform action: CXSetMutedCallAction) {
    // print("🔇 [AppDelegate] ミュート設定: \(action.isMuted)")
    
    // Handle mute/unmute through Agora
    if let agoraManager = agoraManager {
      // Mute/unmute local audio
      agoraManager.setMuted(action.isMuted) { result in
        // print("✅ [AppDelegate] Mute setting applied successfully")
      } rejecter: { error, message, errorInfo in
        // print("❌ [AppDelegate] Mute setting failed: \(message ?? "Unknown error")")
      }
    }
    
    // Notify React Native
    if let callData = currentCallData {
      var responseData = callData
      responseData["action"] = "mute"
      responseData["isMuted"] = action.isMuted
      DispatchQueue.main.async {
        NotificationCenter.default.post(name: NSNotification.Name("CallKitMuteChanged"), object: responseData)
      }
    }
    
    action.fulfill()
  }
  
  
  // 通話が失敗した場合の処理
  func provider(_ provider: CXProvider, perform action: CXStartCallAction) {
    // print("📞 [AppDelegate] 発信開始")
    action.fulfill()
  }
  
  // 通話タイムアウト処理
  func provider(_ provider: CXProvider, timedOutPerforming action: CXAction) {
      // print("⏰ [AppDelegate] CallKitアクションタイムアウト: \(action)")
    
    // タイムアウトの場合も拒否として扱う
    if action is CXAnswerCallAction {
      if let callData = currentCallData {
        var responseData = callData
        responseData["action"] = "timeout"
        DispatchQueue.main.async {
          NotificationCenter.default.post(name: NSNotification.Name("CallKitCallRejected"), object: responseData)
        }
      }
      
      // 🧹 Clean up pending call data on timeout
      UserDefaults.standard.removeObject(forKey: "pendingAgoraCallData")
      UserDefaults.standard.removeObject(forKey: "pendingCallEvent")
      UserDefaults.standard.synchronize()
      
      // 🗂️ Clean up pending call data file
      CallEventBridge().clearPendingCallDataFile()
      
      print("🧹 [AppDelegate] Pending call data cleaned up on call timeout")
    }
  }
  
  func provider(_ provider: CXProvider, didActivate audioSession: AVAudioSession) {
    print("🔊 [AppDelegate] オーディオセッション有効化")
    print("[Mic][AppDelegate] CallKit didActivate: current route: \(audioSession.currentRoute)")
    if let input = audioSession.availableInputs?.first(where: { $0.portType == .builtInMic }) {
        print("[Mic][AppDelegate] Built-in mic available: \(input.portName)")
    } else {
        print("[Mic][AppDelegate] Built-in mic NOT available")
    }
    
    // Configure audio session for voice calls after CallKit activates it
    do {
        // Use more specific options for voice calls - REMOVED .defaultToSpeaker to prevent initial loud speaker
        try audioSession.setCategory(.playAndRecord, 
                                   mode: .voiceChat, 
                                   options: [.allowBluetooth, .allowBluetoothA2DP])
        
        try audioSession.setPreferredSampleRate(48000.0)
        try audioSession.setPreferredIOBufferDuration(0.005)
        
        // Don't call setActive here - CallKit has already activated it
        print("✅ [AppDelegate] Audio session configured successfully after CallKit activation")
        
        // 🔥 FIXED: Set a flag to indicate CallKit audio session is active
        UserDefaults.standard.set(true, forKey: "callKitAudioActive")
        UserDefaults.standard.synchronize()
        
        // 🔥 NEW: Immediately set speaker mode to earpiece to prevent loud initial audio (only if user hasn't manually set it)
        if let agoraManager = agoraManager, !userManuallySetSpeakerMode {
            agoraManager.setSpeakerphone(false) { result in
                print("✅ [AppDelegate] Immediate speaker mode set to earpiece after CallKit activation")
            } rejecter: { error, message, errorInfo in
                print("❌ [AppDelegate] Failed to set immediate speaker mode: \(message ?? "Unknown error")")
            }
        } else if userManuallySetSpeakerMode {
            print("🔊 [AppDelegate] Skipping automatic speaker mode setting - user has manually set it")
        }
        
    } catch {
        print("❌ [AppDelegate] Failed to configure audio session after CallKit activation: \(error)")
    }
  }
  
  func provider(_ provider: CXProvider, didDeactivate audioSession: AVAudioSession) {
    print("🔇 [AppDelegate] オーディオセッション無効化")
    
    // 🔥 FIXED: Clear the CallKit audio active flag
    UserDefaults.standard.set(false, forKey: "callKitAudioActive")
    UserDefaults.standard.synchronize()
    
    // Let CallKit handle the audio session deactivation
    print("✅ [AppDelegate] CallKit audio session deactivated")
  }
  private func startAgoraCall(with callData: [String: Any]) {
    print("🔧 [AppDelegate] Agora通話開始 callData: \(callData)")
    
    // Reset the manual speaker mode flag for new calls
    userManuallySetSpeakerMode = false
    print("🔊 [AppDelegate] Reset manual speaker mode flag for new call")
    
    // Initialize speaker state tracking
    let audioSession = AVAudioSession.sharedInstance()
    previousSpeakerState = audioSession.currentRoute.outputs.contains { $0.portType == .builtInSpeaker }
    print("🔊 [AppDelegate] Initial speaker state: \(previousSpeakerState)")
    
    guard let agoraManager = agoraManager else {
        print("❌ [AppDelegate] AgoraManager not initialized")
        return
    }
    
    // Validate callData
    guard !callData.isEmpty else {
        print("❌ [AppDelegate] Empty callData provided")
        return
    }
    
    let channelName = callData["channelName"] as? String ?? "default-channel"
    let token = callData["token"] as? String ?? ""
    
    // Generate receiver's UID based on their user ID
    let receiverUid: UInt
    if let remoteUid = callData["remoteUid"] as? Int {
        receiverUid = UInt(remoteUid)
    } else if let remoteUidStr = callData["remoteUid"] as? String, let remoteUidInt = Int(remoteUidStr) {
        receiverUid = UInt(remoteUidInt)
    } else if let receiverId = callData["receiverId"] as? String {
        receiverUid = UInt(stringToUid(receiverId))
    } else if let callerId = callData["callerId"] as? String {
        receiverUid = UInt(stringToUid(callerId))
    } else {
        receiverUid = UInt(arc4random_uniform(1000000))
    }
    
    print("📞 [AppDelegate] Agora通話パラメータ: channel=\(channelName), receiverUid=\(receiverUid)")
    
    // Don't configure audio session here - CallKit will handle it
    // configureAudioSessionForCall()
    
    // Re-initialize Agora engine to ensure clean state
    agoraManager.initializeAgoraEngine { [weak self] result in
        guard let self = self else {
            print("❌ [AppDelegate] Self deallocated during Agora initialization")
            return
        }
        
        print("✅ [AppDelegate] Agoraエンジン再初期化完了")
        
        // 🔥 NEW: Set speaker mode to earpiece immediately after engine initialization (only if user hasn't manually set it)
        if !userManuallySetSpeakerMode {
            agoraManager.setSpeakerphone(false) { result in
                print("✅ [AppDelegate] Early speaker mode set to earpiece after engine init")
            } rejecter: { error, message, errorInfo in
                print("❌ [AppDelegate] Failed to set early speaker mode: \(message ?? "Unknown error")")
            }
        } else {
            print("🔊 [AppDelegate] Skipping early speaker mode setting - user has manually set it")
        }
        
        // Small delay to ensure audio session is properly activated by CallKit
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            // Double-check audio session state before joining
            let audioSession = AVAudioSession.sharedInstance()
            print("✅ [AppDelegate] Agoraエンジン再初期化完了 receiverUid: \(receiverUid)")
            agoraManager.joinChannel(token, channelName: channelName, uid: receiverUid) { [weak self] joinResult in
                guard let self = self else {
                    print("❌ [AppDelegate] Self deallocated during Agora join")
                    return
                }
                
                print("✅ [AppDelegate] Agoraチャンネル参加完了")
                
                // Report call as connected to CallKit to keep it in foreground
                if let callUUID = self.currentCallUUID {
                    self.callKitProvider?.reportCall(with: callUUID, updated: CXCallUpdate())
                    print("✅ [AppDelegate] CallKit call reported as connected after Agora join")
                }
                
                // Ensure microphone is not muted
                agoraManager.setMuted(false) { result in
                    print("✅ [AppDelegate] Microphone unmuted")
                    
                    // Double-check mute state
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
                        agoraManager.setMuted(false) { result in
                            print("✅ [AppDelegate] Microphone unmute confirmed")
                        } rejecter: { error, message, errorInfo in
                            print("❌ [AppDelegate] Microphone unmute confirmation failed: \(message ?? "Unknown error")")
                        }
                    }
                } rejecter: { error, message, errorInfo in
                    print("❌ [AppDelegate] Failed to unmute: \(message ?? "Unknown error")")
                }
                
                // Set initial speaker mode to false (earpiece) - only if user hasn't manually set it
                if !userManuallySetSpeakerMode {
                    agoraManager.setSpeakerphone(false) { result in
                        print("✅ [AppDelegate] Initial speaker mode set to earpiece")
                    } rejecter: { error, message, errorInfo in
                        print("❌ [AppDelegate] Failed to set initial speaker mode: \(message ?? "Unknown error")")
                    }
                } else {
                    print("🔊 [AppDelegate] Skipping initial speaker mode setting - user has manually set it")
                }
                
                // Notify React Native
                DispatchQueue.main.async {
                    NotificationCenter.default.post(
                        name: NSNotification.Name("AgoraCallStarted"),
                        object: [
                            "channelName": channelName,
                            "uid": receiverUid,
                            "success": true
                        ]
                    )
                }
            } rejecter: { error, message, errorInfo in
                print("❌ [AppDelegate] Agoraチャンネル参加失敗: \(message ?? "Unknown error")")
            }
        }
    } rejecter: { error, message, errorInfo in
          print("❌ [AppDelegate] Agoraエンジン初期化失敗: \(message ?? "Unknown error")")
    }
}
  private func endAgoraCall() {
    print("📵 [AppDelegate] Agora通話終了")
    
    guard let agoraManager = agoraManager else {
      print("❌ [AppDelegate] AgoraManager not initialized")
      return
    }
    
    agoraManager.leaveChannel { [weak self] result in
      guard let self = self else {
        print("❌ [AppDelegate] Self deallocated during Agora leave")
        return
      }
      
      print("✅ [AppDelegate] Agoraチャンネル離脱完了")
      
      // Clean up audio session
      self.cleanupAudioSession()
      
      // エンジンを破棄
      agoraManager.destroyEngine { result in
        print("✅ [AppDelegate] Agoraエンジン破棄完了")
      } rejecter: { error, message, errorInfo in
        print("❌ [AppDelegate] Agoraエンジン破棄失敗: \(message ?? "Unknown error")")
      }
    } rejecter: { error, message, errorInfo in
      print("❌ [AppDelegate] Agoraチャンネル離脱失敗: \(message ?? "Unknown error")")
    }
  }
}
private func debugAudioState() {
    let audioSession = AVAudioSession.sharedInstance()
    
    // print("🔍 [DEBUG] Audio Session State:")
    // print("  Category: \(audioSession.category)")
    // print("  Mode: \(audioSession.mode)")
    // print("  Options: \(audioSession.categoryOptions)")
    //
    print("  Record Permission: \(audioSession.recordPermission)")
}
// MARK: - PKPushRegistryDelegate
extension AppDelegate: PKPushRegistryDelegate {
  func pushRegistry(_ registry: PKPushRegistry, didUpdate pushCredentials: PKPushCredentials, for type: PKPushType) {
    print("🔑 [AppDelegate] VoIP Push Token更新")
    
    let deviceToken = pushCredentials.token.map { String(format: "%02x", $0) }.joined()
    print("📱 [AppDelegate] VoIP Device Token: \(deviceToken)")
    
    // UserDefaultsに保存（React Nativeからアクセス可能）
    DispatchQueue.main.async { [weak self] in
      guard let self = self else {
        print("❌ [AppDelegate] Self deallocated during VoIP token update")
        return
      }
      
      do {
      UserDefaults.standard.set(deviceToken, forKey: "@voip_token")
      UserDefaults.standard.synchronize()
        print("💾 [AppDelegate] VoIP TokenをUserDefaultsに保存: \(deviceToken.prefix(10))...")
      
      // React NativeにVoIP Tokenを送信（AsyncStorageに保存される）
      NotificationCenter.default.post(name: NSNotification.Name("VoIPTokenUpdated"), object: [
        "voipToken": deviceToken,
        "timestamp": Date().timeIntervalSince1970
      ])
      print("📤 [AppDelegate] VoIP TokenをReact Nativeに送信: \(deviceToken.prefix(10))...")
      
      // 🔧 AsyncStorageへの保存はReact Native側で処理される
      // RCTAsyncLocalStorageは新しいReact Nativeバージョンでは使用できないため、
      // React Native側のVoIPTokenUpdatedイベントで処理される
      } catch {
        print("❌ [AppDelegate] Failed to save VoIP token: \(error)")
      }
    }
  }
  
  func pushRegistry(_ registry: PKPushRegistry, didReceiveIncomingPushWith payload: PKPushPayload, for type: PKPushType, completion: @escaping () -> Void) {

    // SIMPLIFIED: Handle VoIP pushes directly
    if type == .voIP {
        handleVoIPPush(payload: payload.dictionaryPayload, completion: completion)
    } else {
        print("✅ [AppDelegate] Non-VoIP push received, calling completion")
        completion()
    }
  }



  
  private func handleVoIPPush(payload: [AnyHashable: Any], completion: @escaping () -> Void) {
    print("🔍 [AppDelegate] VoIP Push Payload: \(payload)")

    // Validate payload structure first
    guard !payload.isEmpty else {
        print("❌ [AppDelegate] Empty VoIP payload received")
        completion()
        return
    }

    // Check for endCall type first
    if let type = payload["type"] as? String, type == "endCall" {
        print("📴 Received endCall VoIP push")
        DispatchQueue.main.async {
            NotificationCenter.default.post(name: NSNotification.Name("EndCustomCallScreen"), object: nil)
        }
        // CallEventBridge().clearPendingCallDataFile()
        endCall()
        completion()
        return
    }

    // Save payload to UserDefaults
    UserDefaults.standard.set(payload, forKey: "latestVoipData")
    UserDefaults.standard.synchronize()
    
    // SIMPLIFIED: Extract basic call info
    var callerName = "不明な発信者"
    var callerId = ""
    var callData: [String: Any] = [:]
    
    // Get current user's ID
    let currentUserId = UserDefaults.standard.string(forKey: "current_user_id")
    
    // Simple payload parsing - try multiple patterns
    if let custom = payload["custom"] as? [String: Any],
       let additionalData = custom["a"] as? [String: Any],
       let data = additionalData["data"] as? [String: Any] {
        // Pattern 1: custom.a.data
        callerName = data["callerName"] as? String ?? "不明な発信者"
        callerId = data["callerId"] as? String ?? ""
        callData = data
    } else if let isCall = payload["isCall"] as? Bool, isCall == true {
        // Pattern 2: direct fields
        callerName = payload["callerName"] as? String ?? "不明な発信者"
        callerId = payload["callerId"] as? String ?? ""
        callData = payload as? [String: Any] ?? [:]
    }
    
    // Add required fields
    if let token = payload["token"] as? String {
        callData["token"] = token
    }
    if let remoteUid = payload["remoteUid"] as? Int {
        callData["remoteUid"] = remoteUid
    } else if let remoteUidStr = payload["remoteUid"] as? String, let remoteUidInt = Int(remoteUidStr) {
        callData["remoteUid"] = remoteUidInt
    }
    if let userId = currentUserId {
        callData["receiverId"] = userId
    }
    
    print("📞 [AppDelegate] Simplified call detection: callerName=\(callerName), callerId=\(callerId)")
    
    // SIMPLIFIED: Check if this is a call - try multiple patterns
    let isCall = payload["isCall"] as? Bool ?? false
    
    // Check custom.isCall pattern
    var customIsCall = false
    if let custom = payload["custom"] as? [String: Any],
       let additionalData = custom["a"] as? [String: Any] {
        customIsCall = additionalData["isCall"] as? Bool ?? false
    }
    
    
    let hasCallerName = !callerName.isEmpty && callerName != "不明な発信者"
    
    if (isCall || customIsCall || hasCallerName) && !callerName.isEmpty {
        print("📞 [AppDelegate] Call detected, reporting to CallKit")
        
        // Report to CallKit immediately
        displayIncomingCall(callerName: callerName, callerId: callerId, callData: callData)
        
        // Call completion after a short delay
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
            print("✅ [AppDelegate] VoIP push completion called")
            completion()
        }
        return
    }
    
    // Not a call, just complete
    print("ℹ️ [AppDelegate] Not a call, completing")
    completion()
  }
  @objc func audioRouteChanged(notification: Notification) {
    print("🔄 [AppDelegate] Audio route changed")
    
    guard let userInfo = notification.userInfo,
          let reasonValue = userInfo[AVAudioSessionRouteChangeReasonKey] as? UInt,
          let reason = AVAudioSession.RouteChangeReason(rawValue: reasonValue) else {
        print("❌ [AppDelegate] Invalid audio route change notification")
        return
    }
    
    let audioSession = AVAudioSession.sharedInstance()
    let currentRoute = audioSession.currentRoute
    
    print("🔊 [AppDelegate] Route change reason: \(reason.rawValue)")
    print("🔊 [AppDelegate] Current route: \(currentRoute)")
    
    // Check if this is a speaker-related route change
    let isSpeakerActive = currentRoute.outputs.contains { $0.portType == .builtInSpeaker }
    let wasSpeakerActive = previousSpeakerState
    
    print("🔊 [AppDelegate] Speaker state - was: \(wasSpeakerActive), now: \(isSpeakerActive)")
    
    // Update the previous state for next comparison
    previousSpeakerState = isSpeakerActive
    
    // Handle different route change reasons
    switch reason {
    case .newDeviceAvailable, .oldDeviceUnavailable, .categoryChange, .override:
        print("🔊 [AppDelegate] Audio route changed due to: \(reason)")
        
        // If speaker state actually changed, update our tracking
        if isSpeakerActive != wasSpeakerActive {
            print("🔊 [AppDelegate] Speaker state changed from \(wasSpeakerActive) to \(isSpeakerActive)")
            
            // Mark that user has manually changed speaker mode
            userManuallySetSpeakerMode = true
            
            // Notify React Native about the speaker state change
            if let callData = currentCallData {
                var responseData = callData
                responseData["action"] = "speakerChanged"
                responseData["isSpeakerActive"] = isSpeakerActive
                
                DispatchQueue.main.async {
                    NotificationCenter.default.post(
                        name: NSNotification.Name("CallKitSpeakerChanged"), 
                        object: responseData
                    )
                }
            }
        }
        
    default:
        print("🔊 [AppDelegate] Audio route changed for other reason: \(reason)")
    }
  }
  
  // MARK: - Utility Functions
  
  // Convert string to UID using the same hash function as React Native
  private func stringToUid(_ str: String) -> UInt32 {
    var hash: UInt32 = 0
    for char in str {
      hash = ((hash << 5) &- hash) &+ UInt32(char.asciiValue ?? 0)
    }
    return hash
  }
  
  // private func stringToUid(_ str: String) -> UInt32 {
  //   var hash: UInt32 = 0
  //   for char in str {
  //     hash = ((hash << 5) &- hash) &+ UInt32(char.asciiValue ?? 0)
  //   }
  //   return UInt32(abs(Int32(hash)))
  // }

  // Utility function to log messages to a file for debugging PushKit/CallKit events
  func logToFile(_ message: String) {
    let file = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("voip_debug_log.txt")
    let timestamp = Date().description(with: .current)
    let logMessage = "[\(timestamp)] \(message)\n"
    if let data = logMessage.data(using: .utf8) {
        if FileManager.default.fileExists(atPath: file.path) {
            if let handle = try? FileHandle(forWritingTo: file) {
                handle.seekToEndOfFile()
                handle.write(data)
                handle.closeFile()
            }
        } else {
            try? data.write(to: file)
        }
    }
  }
}

