import Foundation
import SocketIO
import React

class CallSocketManager {
    static let shared = CallSocketManager()
    private var manager: SocketManager?
    private var socket: SocketIOClient?
     var isConnected = false
    // Add a queue for emits before connection
    private var emitQueue: [() -> Void] = []

    func connect(withToken token: String) {
        print("tokenasdasasdasda: \(token)")
        guard let url = URL(string: "https://dev-scouty-api-muhammad.gmlabs-dev.click/") else { return }
        // guard let url = URL(string: "http://192.168.18.50:3000/") else { return }
        manager = SocketManager(socketURL: url, config: [
            .log(true),
            .compress,
            .extraHeaders(["Authorization": "Bearer \(token)"])
        ])
        socket = manager?.defaultSocket

        socket?.on(clientEvent: .connect) {data, ack in
            print("Socket connected")
            self.isConnected = true
            // Flush queued emits
            self.emitQueue.forEach { $0() }
            self.emitQueue.removeAll()
        }

        socket?.on(clientEvent: .disconnect) {data, ack in
            print("Socket disconnected")
            self.isConnected = false
        }

        // Listen for call events
        socket?.on("call:accepted") { data, ack in
            print("call:accepted received: \(data)")
            // Handle: e.g., join Agora channel
        }
        socket?.on("call:rejected") { data, ack in
            print("call:rejected received: \(data)")
            DispatchQueue.main.async {
                NotificationCenter.default.post(name: NSNotification.Name("CallKitForceEndCall"), object: nil)
            }
        }
        socket?.on("call:ended") { data, ack in
            print("call:ended received: \(data)")
            DispatchQueue.main.async {
                NotificationCenter.default.post(name: NSNotification.Name("CallKitForceEndCall"), object: nil)
            }
            print("call:ended received 2: \(data)")
        }
        socket?.on("call:cancelled") { data, ack in
            print("call:cancelled received: \(data)")
            DispatchQueue.main.async {
                NotificationCenter.default.post(name: NSNotification.Name("CallKitForceEndCall"), object: nil)
            }
        }
        // ...add other event listeners as needed...

        socket?.connect()
    }

    // Add method to check if socket is connected
    func isSocketConnected() -> Bool {
        return isConnected && socket?.status == .connected
    }

    // Add method to ensure socket connection
    func ensureConnection(withToken token: String) {
        if !isSocketConnected() {
            print("🔌 [CallSocketManager] Socket not connected, connecting now...")
            connect(withToken: token)
        } else {
            print("✅ [CallSocketManager] Socket already connected")
        }
    }

    func emitCallRequest(receiverId: String, channelName: String, callerName: String) {
        let emitBlock = { [weak self] in
            self?.socket?.emit("call:request", [
                "receiverId": receiverId,
                "channelName": channelName,
                "callerName": callerName
            ])
        }
        if isConnected {
            emitBlock()
        } else {
            print("Socket not connected, queuing call:request emit")
            emitQueue.append(emitBlock)
        }
    }

    func emitCallAccepted(receiverId: String, channelName: String) {
        print("emitCallAccepted called")
        let emitBlock = { [weak self] in
        print("Emitting call:accepted to \(receiverId) on channel \(channelName)")
            self?.socket?.emit("call:accepted", [
                "receiverId": receiverId,
                "channelName": channelName
            ])
        }
        if isConnected {
            emitBlock()
        } else {
            print("Socket not connected, queuing call:accepted emit")
            emitQueue.append(emitBlock)
        }
    }

    func emitCallRejected(receiverId: String, channelName: String) {
        let emitBlock = { [weak self] in
            self?.socket?.emit("call:rejected", [
                "receiverId": receiverId,
                "channelName": channelName
            ])
        }
        if isConnected {
            emitBlock()
        } else {
            print("Socket not connected, queuing call:rejected emit")
            emitQueue.append(emitBlock)
        }
    }

    func emitCallEnded(receiverId: String, channelName: String, duration: Int) {
        let emitBlock = { [weak self] in
            self?.socket?.emit("call:ended", [
                "receiverId": receiverId,
                "channelName": channelName,
                "duration": duration
            ])
        }
        if isConnected {
            emitBlock()
        } else {
            print("Socket not connected, queuing call:ended emit")
            emitQueue.append(emitBlock)
        }
    }

    func disconnect() {
        socket?.disconnect()
    }
}

@objc(CallSocketManagerBridge)
class CallSocketManagerBridge: NSObject, RCTBridgeModule {
    static func moduleName() -> String! {
        return "CallSocketManagerBridge"
    }

    @objc
    func connectWithToken(_ token: String) {
        CallSocketManager.shared.connect(withToken: token)
    }

    @objc
    func ensureConnectionWithToken(_ token: String) {
        CallSocketManager.shared.ensureConnection(withToken: token)
    }

    @objc
    func isSocketConnected(_ resolve: @escaping RCTPromiseResolveBlock, rejecter reject: @escaping RCTPromiseRejectBlock) {
        resolve(CallSocketManager.shared.isSocketConnected())
    }
}
