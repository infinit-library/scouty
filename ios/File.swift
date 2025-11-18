import Foundation
import React

@objc(CallEventBridge)
class CallEventBridge: NSObject {
  @objc
  static func requiresMainQueueSetup() -> Bool { return true }

  @objc
  func getPendingCallEvent(_ resolve: RCTPromiseResolveBlock, rejecter reject: RCTPromiseRejectBlock) {
    if let event = UserDefaults.standard.dictionary(forKey: "pendingCallEvent") {
      resolve(event)
      UserDefaults.standard.removeObject(forKey: "pendingCallEvent")
    } else {
      resolve(nil)
    }
  }
}
