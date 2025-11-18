import Foundation

@objc(CallSocketManagerBridge)
class CallSocketManagerBridge: NSObject {
  @objc
  func connectWithToken(_ token: String) {
    CallSocketManager.shared.connect(withToken: token)
  }
}