// import { NativeModules, DeviceEventEmitter, Platform } from 'react-native';

// const { AgoraManager } = NativeModules;

// interface AgoraCallData {
//   channelName: string;
//   token: string;
//   uid: number;
//   callerName?: string;
//   callerId?: string;
// }

// class NativeAgoraService {
//   private isInitialized = false;
//   private callListeners: Map<string, Function> = new Map();

//   constructor() {
//     this.setupEventListeners();
//   }

//   private setupEventListeners() {
//     if (Platform.OS !== 'ios') return;

//     // Listen for Agora events from native iOS
//     DeviceEventEmitter.addListener('AgoraCallStarted', (data) => {
//       console.log('📞 [NativeAgoraService] Agora call started:', data);
//       this.notifyListeners('callStarted', data);
//     });

//     DeviceEventEmitter.addListener('AgoraCallError', (data) => {
//       console.log('❌ [NativeAgoraService] Agora call error:', data);
//       this.notifyListeners('callError', data);
//     });

//     DeviceEventEmitter.addListener('AgoraChannelJoined', (data) => {
//       console.log('✅ [NativeAgoraService] Channel joined:', data);
//       this.notifyListeners('channelJoined', data);
//     });

//     DeviceEventEmitter.addListener('AgoraChannelLeft', (data) => {
//       console.log('📵 [NativeAgoraService] Channel left:', data);
//       this.notifyListeners('channelLeft', data);
//     });

//     DeviceEventEmitter.addListener('AgoraLocalUserJoined', (data) => {
//       console.log('🎉 [NativeAgoraService] Local user joined:', data);
//       this.notifyListeners('localUserJoined', data);
//     });

//     DeviceEventEmitter.addListener('AgoraRemoteUserJoined', (data) => {
//       console.log('👤 [NativeAgoraService] Remote user joined:', data);
//       this.notifyListeners('remoteUserJoined', data);
//     });

//     DeviceEventEmitter.addListener('AgoraRemoteUserLeft', (data) => {
//       console.log('👋 [NativeAgoraService] Remote user left:', data);
//       this.notifyListeners('remoteUserLeft', data);
//     });

//     DeviceEventEmitter.addListener('AgoraError', (data) => {
//       console.log('❌ [NativeAgoraService] Agora error:', data);
//       this.notifyListeners('error', data);
//     });
//   }

//   private notifyListeners(event: string, data: any) {
//     const listener = this.callListeners.get(event);
//     if (listener) {
//       listener(data);
//     }
//   }

//   // Initialize Agora engine
//   async initializeEngine(): Promise<boolean> {
//     if (Platform.OS !== 'ios') {
//       console.log('⚠️ [NativeAgoraService] Native Agora only available on iOS');
//       return false;
//     }

//     try {
//       const result = await AgoraManager.initializeAgoraEngine();
//       this.isInitialized = true;
//       console.log('✅ [NativeAgoraService] Agora engine initialized');
//       return result;
//     } catch (error) {
//       console.error('❌ [NativeAgoraService] Failed to initialize Agora engine:', error);
//       return false;
//     }
//   }

//   // Join Agora channel
//   async joinChannel(callData: AgoraCallData): Promise<any> {
//     if (Platform.OS !== 'ios') {
//       throw new Error('Native Agora only available on iOS');
//     }

//     if (!this.isInitialized) {
//       await this.initializeEngine();
//     }

//     try {
//       console.log('🔧 [NativeAgoraService] Joining channel:', callData);
//       const result = await AgoraManager.joinChannel(
//         callData.token,
//         callData.channelName,
//         callData.uid
//       );
//       console.log('✅ [NativeAgoraService] Joined channel successfully:', result);
//       return result;
//     } catch (error) {
//       console.error('❌ [NativeAgoraService] Failed to join channel:', error);
//       throw error;
//     }
//   }

//   // Leave Agora channel
//   async leaveChannel(): Promise<boolean> {
//     if (Platform.OS !== 'ios') {
//       return false;
//     }

//     try {
//       const result = await AgoraManager.leaveChannel();
//       console.log('✅ [NativeAgoraService] Left channel successfully');
//       return result;
//     } catch (error) {
//       console.error('❌ [NativeAgoraService] Failed to leave channel:', error);
//       return false;
//     }
//   }

//   // Set mute state
//   async setMuted(muted: boolean): Promise<boolean> {
//     if (Platform.OS !== 'ios') {
//       return false;
//     }

//     try {
//       const result = await AgoraManager.setMuted(muted);
//       console.log(`✅ [NativeAgoraService] Mute set to: ${muted}`);
//       return result;
//     } catch (error) {
//       console.error('❌ [NativeAgoraService] Failed to set mute:', error);
//       return false;
//     }
//   }

//   // Set speakerphone
//   async setSpeakerphone(enabled: boolean): Promise<boolean> {
//     if (Platform.OS !== 'ios') {
//       return false;
//     }

//     try {
//       const result = await AgoraManager.setSpeakerphone(enabled);
//       console.log(`✅ [NativeAgoraService] Speakerphone set to: ${enabled}`);
//       return result;
//     } catch (error) {
//       console.error('❌ [NativeAgoraService] Failed to set speakerphone:', error);
//       return false;
//     }
//   }

//   // Destroy Agora engine
//   async destroyEngine(): Promise<boolean> {
//     if (Platform.OS !== 'ios') {
//       return false;
//     }

//     try {
//       const result = await AgoraManager.destroyEngine();
//       this.isInitialized = false;
//       console.log('✅ [NativeAgoraService] Agora engine destroyed');
//       return result;
//     } catch (error) {
//       console.error('❌ [NativeAgoraService] Failed to destroy engine:', error);
//       return false;
//     }
//   }

//   // Add event listener
//   addEventListener(event: string, callback: Function) {
//     this.callListeners.set(event, callback);
//   }

//   // Remove event listener
//   removeEventListener(event: string) {
//     this.callListeners.delete(event);
//   }

//   // Check if native Agora is available
//   isAvailable(): boolean {
//     return Platform.OS === 'ios' && AgoraManager != null;
//   }
// }

// export default new NativeAgoraService(); 