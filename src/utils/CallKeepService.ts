import RNCallKeep from 'react-native-callkeep';
import { NativeModules, Platform } from 'react-native';
import uuid from 'react-native-uuid';
import Sound from 'react-native-sound';
import { HOSTNAME } from '../../config';
console.log('🔧 [CallKeepService] NativeModules:', NativeModules);
// グローバル変数の型定義を追加
declare global {
  var pendingCallData: {
    channelName?: string;
    callerName?: string;
    callerImage?: string;
    callerId?: string;
    device_id?: string;
  } | null;
  var handleCallKeepAnswer: ((callData: any) => void) | null;
  var handleCallKeepReject: ((callData: any) => void) | null;
}

interface CallKeepOptions {
  ios: {
    appName: string;
    supportsVideo: boolean;
    maximumCallGroups: string;
    maximumCallsPerCallGroup: string;
    ringtoneSound?: string;
  };
  android: {
    alertTitle: string;
    alertDescription: string;
    cancelButton: string;
    okButton: string;
    imageName?: string;
    additionalPermissions: string[];
    foregroundService?: {
      channelId: string;
      channelName: string;
      notificationTitle: string;
      notificationIcon?: string;
    };
  };
}

class CallKeepService {
  private currentCallId: string | null = null;
  private isSetup = false;
  private ringbackSound: Sound | null = null;
  private rejectCallback: ((callData: any) => void) | null = null;

  setup() {
    if (this.isSetup) return;

    // リングバック音を初期化
    this.initializeRingbackSound();

    const options: CallKeepOptions = {
      ios: {
        appName: 'Scouty',
        supportsVideo: false,
        maximumCallGroups: '1',
        maximumCallsPerCallGroup: '1',
        ringtoneSound: 'ringtone.mp3',
      },
      android: {
        alertTitle: '権限が必要です',
        alertDescription: 'この通話機能を使用するには電話アカウントへのアクセスが必要です',
        cancelButton: 'キャンセル',
        okButton: 'OK',
        imageName: 'ic_launcher',
        additionalPermissions: [],
        foregroundService: {
          channelId: 'com.scoutyapp.call',
          channelName: 'Scouty通話サービス',
          notificationTitle: 'Scoutyで通話中',
          notificationIcon: 'ic_launcher',
        },
      },
    };

    try {
      RNCallKeep.setup(options);
      if (Platform.OS === 'android') {
        RNCallKeep.setAvailable(true);
      }
      
      // オーディオセッションアクティベーションイベントを設定
      RNCallKeep.addEventListener('didActivateAudioSession', this.onAudioSessionActivated);
      
      // 🔥 追加: 通話拒否イベントリスナーを設定
      RNCallKeep.addEventListener('answerCall', this.onAnswerCall);
      RNCallKeep.addEventListener('endCall', this.onEndCall);
      RNCallKeep.addEventListener('didPerformSetMutedCallAction', this.onSetMutedCall);
      RNCallKeep.addEventListener('didToggleHoldCallAction', this.onToggleHoldCall);
      RNCallKeep.addEventListener('didPerformDTMFAction', this.onDTMFAction);
      
      console.log('✅ CallKeep基本設定完了');
      
      this.isSetup = true;
      console.log('CallKeep setup completed');
    } catch (error) {
      console.error('CallKeep setup error:', error);
    }
  }

  private initializeRingbackSound() {
    // サウンドライブラリを初期化
    Sound.setCategory('Playback');
    
    // リングバック音を読み込み
    this.ringbackSound = new Sound('ringback.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.error('リングバック音の読み込みに失敗:', error);
      } else {
        console.log('リングバック音の読み込み成功');
        // ループ再生を設定
        this.ringbackSound?.setNumberOfLoops(-1);
      }
    });
  }

  private onAudioSessionActivated = () => {
    console.log('🔊 オーディオセッションがアクティブになりました - リングバック音を開始');
    this.startRingbackSound();
  };

  private startRingbackSound() {
    if (this.ringbackSound) {
      this.ringbackSound.play((success) => {
        if (success) {
          console.log('✅ リングバック音の再生開始');
        } else {
          console.error('❌ リングバック音の再生に失敗');
        }
      });
    }
  }

  private stopRingbackSound() {
    if (this.ringbackSound) {
      this.ringbackSound.stop(() => {
        console.log('🔇 リングバック音を停止');
      });
    }
  }

  displayIncomingCall(callerName: string, callerImage?: string, callData?: any) {
    if (!this.isSetup) {
      this.setup();
    }

    this.currentCallId = uuid.v4().toString();
    const handle = callerName || '不明';

    console.log('🔔 CallKeep着信表示開始:', { 
      callId: this.currentCallId, 
      handle,
      callerImage,
      callData: callData ? 'あり' : 'なし',
      timestamp: new Date().toISOString()
    });

    try {
      RNCallKeep.displayIncomingCall(
        this.currentCallId,
        handle,
        callerName || '不明',
        'generic',
        false
      );
      
      console.log('✅ CallKeep着信表示成功:', this.currentCallId);
    } catch (error) {
      console.error('❌ CallKeep着信表示エラー:', error);
    }

    return this.currentCallId;
  }

  answerCall(callUUID?: string) {
    const callId = callUUID || this.currentCallId;
    if (callId) {
      // リングバック音を停止
      this.stopRingbackSound();
      RNCallKeep.answerIncomingCall(callId);
    }
  }

  endCall(callUUID?: string) {
    const callId = callUUID || this.currentCallId;
    if (callId) {
      // リングバック音を停止
      this.stopRingbackSound();
      RNCallKeep.endCall(callId);
      if (callId === this.currentCallId) {
        this.currentCallId = null;
      }
    }
  }

  rejectCall(callUUID?: string) {
    const callId = callUUID || this.currentCallId;
    if (callId) {
      // リングバック音を停止
      this.stopRingbackSound();
      RNCallKeep.rejectCall(callId);
      if (callId === this.currentCallId) {
        this.currentCallId = null;
      }
    }
  }

  getCurrentCallId() {
    return this.currentCallId;
  }

  addEventListener(event: any, handler: (data: any) => void) {
    console.log(`🎯 CallKeepService: イベントリスナー登録 - ${event}`);
    try {
      RNCallKeep.addEventListener(event, handler);
    } catch (error) {
      console.error(`❌ CallKeepService: イベントリスナー登録エラー - ${event}:`, error);
    }
  }

  removeEventListener(event: any) {
    RNCallKeep.removeEventListener(event);
  }

  cleanup() {
    if (this.currentCallId) {
      this.endCall();
    }
    
    // リングバック音を停止・解放
    this.stopRingbackSound();
    if (this.ringbackSound) {
      this.ringbackSound.release();
      this.ringbackSound = null;
    }
    
    // 🔥 追加: すべてのイベントリスナーを削除
    RNCallKeep.removeEventListener('didActivateAudioSession');
    RNCallKeep.removeEventListener('answerCall');
    RNCallKeep.removeEventListener('endCall');
    RNCallKeep.removeEventListener('didPerformSetMutedCallAction');
    RNCallKeep.removeEventListener('didToggleHoldCallAction');
    RNCallKeep.removeEventListener('didPerformDTMFAction');
    
    this.currentCallId = null;
    this.rejectCallback = null;
  }

  // VoIP Tokenを取得する関数
  async getVoipToken(): Promise<string | null> {
    if (Platform.OS !== 'ios') {
      console.log('⚠️ VoIP Token取得はiOSでのみサポートされています');
      return null;
    }

    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      
      // まずAsyncStorageから取得を試行
      let storedToken = await AsyncStorage.getItem('@voip_token');
      if (storedToken) {
        console.log('✅ VoIP Token取得成功 (AsyncStorage):', storedToken.substring(0, 10) + '...');
        const token = await AsyncStorage.getItem('@token');
        const response = await fetch(`${HOSTNAME}auth/update-voip-token`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            voip_token: storedToken,
          }),
        });
        return storedToken;
      }
      
      // AsyncStorageにない場合、iOS側からの自動送信を待機
      console.log('🔍 AsyncStorageにVoIP Tokenがないため、iOS側からの自動送信を待機...');
      
      // const { DeviceEventEmitter } = require('react-native');
      
      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          console.log('⏰ VoIP Token取得タイムアウト');
          resolve(null);
        }, 3000);
        
        // const subscription = DeviceEventEmitter.addListener('VoIPTokenUpdated', async (data: any) => {
        //   console.log('📱 VoIPTokenUpdatedイベント受信:', data);
        //   clearTimeout(timeout);
        //   subscription.remove();
          
        //   if (data && data.voipToken) {
        //     console.log('✅ VoIP Token受信成功:', data.voipToken.substring(0, 10) + '...');
            
        //     try {
        //       // AsyncStorageに保存
        //       const token = await AsyncStorage.getItem('@token');
        //       const response = await fetch(`${HOSTNAME}auth/update-voip-token`, {
        //         method: 'PUT',
        //         headers: {
        //           'Content-Type': 'application/json',
        //           'Authorization': `Bearer ${token}`,
        //         },
        //         body: JSON.stringify({
        //           voip_token: data.voipToken,
        //         }),
        //       });
        //       await AsyncStorage.setItem('@voip_token', data.voipToken);

        //       console.log('💾 VoIP TokenをAsyncStorageに保存完了');
        //     } catch (saveError) {
        //       console.error('❌ AsyncStorage保存エラー:', saveError);
        //     }
            
        //     resolve(data.voipToken);
        //   } else {
        //     console.log('❌ VoIPTokenUpdatedイベントにvoipTokenが含まれていません');
        //     resolve(null);
        //   }
        // });
        
        // iOS側は自動的にVoIP Tokenを送信するため、特別な要求は不要
        console.log('⏳ iOS側からのVoIP Token自動送信を待機中...');
      });
      
    } catch (error) {
      console.error('❌ VoIP Token取得エラー:', error);
      return null;
    }
  }

  // VoIP Debug Log Methods
  static async getVoIPDebugLogPath(): Promise<string | null> {
    if (Platform.OS !== 'ios') {
      console.log('⚠️ VoIP Debug Log取得はiOSでのみサポートされています');
      return null;
    }

    try {
      const { CallEventBridge } = require('react-native').NativeModules;
      const path = await CallEventBridge.getVoIPDebugLogPath();
      console.log('📁 VoIP Debug Log Path:', path);
      return path;
    } catch (error) {
      console.error('❌ VoIP Debug Log Path取得エラー:', error);
      return null;
    }
  }

  static async getVoIPDebugLogContent(): Promise<string | null> {
    if (Platform.OS !== 'ios') {
      console.log('⚠️ VoIP Debug Log取得はiOSでののみサポートされています');
      return null;
    }

    try {
      const { CallEventBridge } = require('react-native').NativeModules;
      const content = await CallEventBridge.getVoIPDebugLogContent();
      console.log('📄 VoIP Debug Log Content:', content);
      return content;
    } catch (error) {
      console.error('❌ VoIP Debug Log Content取得エラー:', error);
      return null;
    }
  }

  static async clearVoIPDebugLog(): Promise<boolean> {
    if (Platform.OS !== 'ios') {
      console.log('⚠️ VoIP Debug LogクリアはiOSでのみサポートされています');
      return false;
    }

    try {
      const { CallEventBridge } = require('react-native').NativeModules;
      const result = await CallEventBridge.clearVoIPDebugLog();
      console.log('🗑️ VoIP Debug Log cleared:', result);
      return result;
    } catch (error) {
      console.error('❌ VoIP Debug Logクリアエラー:', error);
      return false;
    }
  }

  // 🔥 新規追加: CallKeepイベントハンドラー
  private onAnswerCall = ({ callUUID }: { callUUID: string }) => {
    console.log('📞 [CallKeepService] 通話応答:', callUUID);
    
    // リングバック音を停止
    this.stopRingbackSound();
    
    // グローバルな通話データを取得
    if (global.pendingCallData) {
      console.log('🎯 [CallKeepService] 通話データを使用して応答処理');
      
      // React Nativeのナビゲーション処理をトリガー
      if (global.handleCallKeepAnswer) {
        global.handleCallKeepAnswer(global.pendingCallData);
      }
    }
  };

  private onEndCall = ({ callUUID }: { callUUID: string }) => {
    console.log('📵 [CallKeepService] 通話終了/拒否:', callUUID);
    
    // リングバック音を停止
    this.stopRingbackSound();
    
    // 🔥 重要: 通話拒否の処理
    if (global.pendingCallData) {
      console.log('🚫 [CallKeepService] 通話拒否として処理 - Socket.ioに通知');
      
      // グローバルな拒否ハンドラーを呼び出し
      if (global.handleCallKeepReject) {
        global.handleCallKeepReject(global.pendingCallData);
      }
      
      // 通話データをクリア
      global.pendingCallData = null;
    }
    
    // CallKeepの通話IDをクリア
    if (callUUID === this.currentCallId) {
      this.currentCallId = null;
    }
  };

  private onSetMutedCall = ({ muted, callUUID }: { muted: boolean; callUUID: string }) => {
    console.log('🔇 [CallKeepService] ミュート設定:', { muted, callUUID });
  };

  private onToggleHoldCall = ({ hold, callUUID }: { hold: boolean; callUUID: string }) => {
    console.log('⏸️ [CallKeepService] 保留設定:', { hold, callUUID });
  };

  private onDTMFAction = ({ digits, callUUID }: { digits: string; callUUID: string }) => {
    console.log('📱 [CallKeepService] DTMF入力:', { digits, callUUID });
  };
}

export default new CallKeepService();

// VoIP Token取得用の独立した関数をエクスポート
export const getVoipToken = async (): Promise<string | null> => {
  const service = new CallKeepService();
  const token = await service.getVoipToken();
  console.log('🔍 [CallKeepService] VoIP Token取得完了', token);
  return token;
}; 

export const getLatestVoipData = async (): Promise<any | null> => {
  if (NativeModules.CallEventBridge && NativeModules.CallEventBridge.getLatestVoipData) {
    try {
      return await NativeModules.CallEventBridge.getLatestVoipData();
    } catch (e) {
      return null;
    }
  }
  return null;
}; 