import Foundation

@objc(NativeStorageBridge)
class NativeStorageBridge: NSObject {
  
  @objc
  func saveToUserDefaults(_ key: String, value: String) {
    UserDefaults.standard.set(value, forKey: key)
  }

  @objc
  func getFromUserDefaults(_ key: String, resolver: RCTPromiseResolveBlock, rejecter: RCTPromiseRejectBlock) {
    if let value = UserDefaults.standard.string(forKey: key) {
      resolver(value)
    } else {
      resolver(nil)
    }
  }
}
