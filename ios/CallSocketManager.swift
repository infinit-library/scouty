import Foundation
import SocketIO

class CallSocketManager {
    static let shared = CallSocketManager()
    private var manager: SocketManager?
    private var socket: SocketIOClient?
    var isConnected = false
    private var emitQueue: [() -> Void] = []
    private var isCallEnding = false

    func connect(withToken token: String) {
        print("tokenasdas: \(token)")
        guard let url = URL(string: "https://dev-scouty-api-muhammad.gmlabs-dev.click/") else { return }
        // guard let url = URL(string: "http://192.168.18.50:3000/") else { return }
        manager = SocketManager(socketURL: url, config: [
            .log(true),
            .compress,
            .extraHeaders(["Authorization": "Bearer \(token)"])
        ])
        socket = manager?.defaultSocket
        print("token: \(token)")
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
            // Handle: show rejected UI
        }
        socket?.on("call:canceled") { data, ack in
            print("call:canceled received: \(data)")
            DispatchQueue.main.async {
                NotificationCenter.default.post(name: NSNotification.Name("CallKitForceEndCall"), object: nil)
            }
            // Handle: show rejected UI
        }
        socket?.on("call:ended") { data, ack in
            print("call:ended received: \(data)")
            print("I am here")
            DispatchQueue.main.async {
                NotificationCenter.default.post(name: NSNotification.Name("CallKitForceEndCall"), object: nil)
                // Clear pending call data file when call ends
                CallEventBridge().clearPendingCallDataFile()
            }
            // Handle: clean up call
        }
        // ...add other event listeners as needed...

        socket?.connect()
    }

    private func emitOrQueue(_ emitBlock: @escaping () -> Void) {
        if isConnected {
            emitBlock()
        } else {
            print("Socket not connected, queuing emit")
            emitQueue.append(emitBlock)
        }
    }

    func emitCallRequest(receiverId: String, channelName: String, callerName: String) {
        emitOrQueue {
            self.socket?.emit("call:request", [
                "receiverId": receiverId,
                "channelName": channelName,
                "callerName": callerName
            ])
        }
    }

    func emitCallAccepted(receiverId: String, channelName: String) {
        emitOrQueue {
            self.socket?.emit("call:accepted", [
                "receiverId": receiverId,
                "channelName": channelName
            ])
        }
    }

    func emitCallRejected(receiverId: String, channelName: String) {
        print("emitCallRejected called")
        emitOrQueue {
            self.socket?.emit("call:rejected", [
                "receiverId": receiverId,
                "channelName": channelName
            ])
        }
    }

    func emitCallEnded(receiverId: String, channelName: String, duration: Int) {
        emitOrQueue {
            self.socket?.emit("call:ended", [
                "receiverId": receiverId,
                "channelName": channelName,
                "duration": duration
            ])
        }
    }

    func disconnect() {
        socket?.disconnect()
        isConnected = false
        emitQueue.removeAll()
    }
}
