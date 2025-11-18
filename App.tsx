import React, { useState, useEffect, useRef } from 'react';
import Navigation from './src/navigation/Navigation';
import store from './src/redux/store';
import { Provider } from 'react-redux';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CaptureProtection } from 'react-native-capture-protection';
import { OneSignal, LogLevel } from 'react-native-onesignal';
import {  getToken } from './src/redux/slices/userSlice';
import { UnreadMessageProvider } from './src/context/UnreadMessage';
import { CallProvider } from './src/context/CallContext';
import io from 'socket.io-client';
import { SOCKET_HOSTNAME } from './config';
import { AppState, AppStateStatus, Platform, DeviceEventEmitter, NativeModules, NativeEventEmitter } from 'react-native';
import { navigationRef, reset } from './src/navigation/NavigationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HOSTNAME } from './config';
import CallKeepService from './src/utils/CallKeepService';
const { NativeStorageBridge } = NativeModules;
import './src/utils/popupManager';
import IncomingCallBanner from './src/components/IncomingCallBanner';
import CallOverlay from './src/components/call/CallOverlay';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Add type declaration for global variable
declare global {
    var pendingCallData: {
        channelName?: string;
        callerName?: string;
        callerImage?: string;
        callerId?: string;
        device_id?: string;
    } | null;
    var showIncomingCallBanner: ((callInfo: any) => void) | null;
    var hideIncomingCallBanner: (() => void) | null;
    var endCallKeepCall: (() => void) | null;
    var handleCallKeepAnswer: ((callData: any) => void) | null;
    var handleCallKeepReject: ((callData: any) => void) | null;
}

// Initialize global variable
global.pendingCallData = null;

interface NotificationData {
  data: {
    channelName?: string;
    callerName?: string;
    callerImage?: string;
    callerId?: string;
    device_id?: string;
    userImage?: string;
  }
  isCall?: boolean;
  acceptCalling?: boolean;
  user_id?: string;
  userImage?: string;
}

// マイク許可リクエスト状態管理のためのシングルトンクラス
class MicPermissionState {
  private static instance: MicPermissionState;
  private isRequesting: boolean = false;
  private listeners: Array<(isRequesting: boolean) => void> = [];

  public static getInstance(): MicPermissionState {
    if (!MicPermissionState.instance) {
      MicPermissionState.instance = new MicPermissionState();
    }
    return MicPermissionState.instance;
  }

  public setIsRequesting(isRequesting: boolean): void {
    this.isRequesting = isRequesting;
    this.listeners.forEach(listener => listener(isRequesting));
  }

  public getIsRequesting(): boolean {
    return this.isRequesting;
  }

  public addListener(listener: (isRequesting: boolean) => void): void {
    this.listeners.push(listener);
  }

  public removeListener(listener: (isRequesting: boolean) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }
}

export const micPermissionState = MicPermissionState.getInstance();

const { CallEventBridge } = NativeModules;
console.log('🔧 [App] CallEventBridge:', CallEventBridge);
const callEventEmitter = Platform.OS === 'ios' ? new NativeEventEmitter(CallEventBridge) : null;
// Helper to navigate to AgoraCall with call data
function navigateToAgoraCall(callData: any) {
  if (!callData) return;
  if (navigationRef.isReady()) {
    navigationRef.navigate('AgoraCall', {
      channelName: callData.channelName || '',
      receiverName: callData.callerName || '',
      receiverImage: callData.callerImage || '',
      receiverId: callData.callerId || '',
      device_id: callData.device_id || '',
      isIncoming: true,
      fromCallKit: true,
      answered: true,
    });
  }
}

const App = () => {
  const [isOneSignalInitialized, setIsOneSignalInitialized] = useState(false);
  const [oneSignalInitCount, setOneSignalInitCount] = useState(0);
  const [lastVoipTokenSent, setLastVoipTokenSent] = useState<string | null>(null);
  const [_showClockInReminder, _setShowClockInReminder] = useState(false);
  const [_isExtendedHours, _setIsExtendedHours] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [showIncomingCallBanner, setShowIncomingCallBanner] = useState(false);
  const [incomingCallInfo, setIncomingCallInfo] = useState<{
    callerName: string;
    callerImage: string;
    channelName: string;
    callerId: string;
    device_id: string;
  } | null>(null);
  const [incomingCallData, setIncomingCallData] = useState<{
    callerName: string;
    callerImage: string;
    channelName: string;
    callerId: string;
    device_id: string;
  } | null>(null);
  const [isInCall, setIsInCall] = useState(false);
  const [wasCallAnswered, setWasCallAnswered] = useState(false);
  const [isMicPermissionRequesting, setIsMicPermissionRequesting] = useState(false);
  const previousAppStateRef = useRef(AppState.currentState);

  useEffect(() => {
    const getToken22 = async (): Promise<string | null> => {
      const token = await getToken()
      console.log('🔧 [App] token:', token);
      if (token) {
        NativeStorageBridge.saveToUserDefaults('token', token);
      }
      return token;
    }
    getToken22();

    const clearOldCallState = async () => {
      try {
        const callAnswered = await AsyncStorage.getItem('@call_answered');
        const inCall = await AsyncStorage.getItem('@in_call');
        
        if (callAnswered === 'true' || inCall === 'true') {
          console.log('[App] アプリ起動時: 古い通話状態を検出 - クリア実行');
          await AsyncStorage.removeItem('@call_answered');
          await AsyncStorage.removeItem('@in_call');
          console.log('✅ [App] アプリ起動時: 古い通話状態のクリア完了');
        }
      } catch (error) {
        console.error('❌ [App] アプリ起動時の通話状態クリアエラー:', error);
      }
    };
    clearOldCallState();
  }, []);
  useEffect(() => {
    const handleMicPermissionChange = (isRequesting: boolean) => {
      setIsMicPermissionRequesting(isRequesting);
    };
    micPermissionState.addListener(handleMicPermissionChange);
    return () => {
      micPermissionState.removeListener(handleMicPermissionChange);
    };
  }, []);
    useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      const previousAppState = previousAppStateRef.current;
      previousAppStateRef.current = nextAppState;
      setAppState(nextAppState);
      
      if (previousAppState === 'active' && (nextAppState === 'background' || nextAppState === 'inactive')) {
        console.log('[App] バックグラウンドへの移行検知');
        
        const currentRouteName = navigationRef.getCurrentRoute()?.name;
        console.log('[App] 現在のルート:', currentRouteName);
        
        const isActuallyInCall = currentRouteName === 'AgoraCall';
        
        if (isActuallyInCall) {
          console.log('📞 [App] 通話中のため、認証画面への遷移をスキップ');
          return;
        }
        
        if (isMicPermissionRequesting) {
          console.log('[App] マイク許可リクエスト中のため、認証画面への遷移をスキップ');
          return;
        }
        
        console.log('[App] バックグラウンド移行 - 認証画面に遷移');
        
        if (navigationRef.isReady()) {
          try {
            reset('getStarted');
            console.log('✅ [App] バックグラウンド移行時の認証画面への遷移成功');
          } catch (error) {
            console.error('❌ [App] バックグラウンド移行時の認証画面への遷移に失敗:', error);
          }
        }
      }
      
      if ((previousAppState === 'inactive' || previousAppState === 'background') && nextAppState === 'active') {
        console.log('[App] バックグラウンドから復帰検知');
        
        let callAnsweredFromStorage = false;
        let inCallFromStorage = false;
        try {
          const callAnswered = await AsyncStorage.getItem('@call_answered');
          const inCall = await AsyncStorage.getItem('@in_call');
          callAnsweredFromStorage = callAnswered === 'true';
          inCallFromStorage = inCall === 'true';
          console.log('[App] AsyncStorage通話状態 - 応答済み:', callAnsweredFromStorage, '通話中:', inCallFromStorage);
        } catch (error) {
          console.error('❌ [App] AsyncStorageからの通話状態取得エラー:', error);
        }
        
        console.log('[App] メモリ上の通話状態 - 応答済み:', wasCallAnswered, '通話中:', isInCall);
        
        const currentRouteName = navigationRef.getCurrentRoute()?.name;
        console.log('[App] 現在のルート:', currentRouteName);
        
        const isActuallyInCall = currentRouteName === 'AgoraCall';
        
        if (isActuallyInCall) {
          console.log('📞 [App] 実際に通話画面にいるため、復帰処理をスキップ');
          return;
        }
        
        if (callAnsweredFromStorage || inCallFromStorage) {
          console.log('[App] 通話画面にいないのに通話状態が残っている - AsyncStorageをクリア');
          try {
            await AsyncStorage.removeItem('@call_answered');
            await AsyncStorage.removeItem('@in_call');
            console.log('✅ [App] AsyncStorageの古い通話状態をクリア完了');
          } catch (error) {
            console.error('❌ [App] AsyncStorage通話状態クリアエラー:', error);
          }
        }
        
        if (wasCallAnswered || isInCall) {
          console.log('[App] メモリ上の通話状態をクリア');
          setWasCallAnswered(false);
          setIsInCall(false);
        }
        
        const isAuthScreen = currentRouteName === 'getStarted' || 
                            currentRouteName === 'sessionCheck' || 
                            currentRouteName === 'login' || 
                            currentRouteName === 'signup' || 
                            currentRouteName === 'otp' || 
                            currentRouteName === 'storeOwnerSignup' || 
                            currentRouteName === 'success' || 
                            currentRouteName === 'termsScreen';
        
        if (!isAuthScreen) {
          console.log('[App] バックグラウンドから復帰 - 認証画面ではないため認証画面に遷移');
          
          if (navigationRef.isReady()) {
            try {
              reset('getStarted');
              console.log('✅ [App] バックグラウンド復帰時の認証画面への遷移成功');
            } catch (error) {
              console.error('❌ [App] バックグラウンド復帰時の認証画面への遷移に失敗:', error);
            }
          }
        } else {
          console.log('[App] バックグラウンドから復帰 - 既に認証画面のためSessionCheckによる認証処理に委任');
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // 追加のバックグラウンド復帰検知（iOSのみ）
    let focusListener: any = null;
    if (Platform.OS === 'ios') {
      // アプリフォーカスイベントリスナー
      focusListener = DeviceEventEmitter.addListener(
        'RNCallKeepDidActivateAudioSession',
        async () => {
          console.log('[App] AudioSession アクティベーション検知');
          
          const currentRouteName = navigationRef.getCurrentRoute()?.name;
          console.log('[App] 現在のルート:', currentRouteName);
          
          const isActuallyInCall = currentRouteName === 'AgoraCall';
          
          if (isActuallyInCall) {
            console.log('[App] 実際に通話画面にいるため、AudioSession復帰での認証画面への遷移をスキップ');
            return;
          }
          
          try {
            const callAnswered = await AsyncStorage.getItem('@call_answered');
            const inCall = await AsyncStorage.getItem('@in_call');
            const callAnsweredFromStorage = callAnswered === 'true';
            const inCallFromStorage = inCall === 'true';
            
            if (callAnsweredFromStorage || inCallFromStorage) {
              console.log('[App] AudioSession復帰時: 通話画面にいないのに通話状態が残っている - AsyncStorageをクリア');
              await AsyncStorage.removeItem('@call_answered');
              await AsyncStorage.removeItem('@in_call');
              console.log('✅ [App] AudioSession復帰時: AsyncStorageの古い通話状態をクリア完了');
            }
          } catch (error) {
            console.error('❌ [App] AudioSession復帰での通話状態取得・クリアエラー:', error);
          }
          
          if (wasCallAnswered || isInCall) {
            console.log('[App] AudioSession復帰時: メモリ上の通話状態をクリア');
            setWasCallAnswered(false);
            setIsInCall(false);
          }
          
          if (isMicPermissionRequesting) {
            console.log('[App] マイク許可リクエスト中のため、認証画面への遷移をスキップ');
            return;
          }
          
          console.log('[App] AudioSession復帰 - AppStateChangeによる認証処理に委任');
        }
      );
    }

    // iOS: CallKitイベントリスナー設定
    let iosCallKitSubscriptions: any[] = [];
    if (Platform.OS === 'ios' && callEventEmitter) {
      console.log('🎧 callEventEmitter', callEventEmitter.addListener);
      iosCallKitSubscriptions = [
        callEventEmitter.addListener(
          'CallKitIncomingCall',
          (callData) => {
            console.log('📞 [App] CallKit着信イベント受信:', callData);
            if (wasCallAnswered || isInCall) {
              console.log('📞 [App] 通話応答済みのため着信画面遷移をスキップ');
              return;
            }
            if (navigationRef.isReady()) {
              console.log('📞 [App] 着信画面に遷移（応答前）');
              navigationRef.navigate('AgoraCall' as any, {
                channelName: callData.channelName,
                callerName: callData.callerName,
                callerImage: callData.callerImage,
                callerId: callData.callerId,
                device_id: callData.device_id,
                isReceiver: true,
                fromCallKit: true,
                answered: false
              } as never);
            }
          }
        ),
        // callEventEmitter.addListener(
        //   'CallKitCallAnswered',
        //   async (callData) => {
        //     console.log('✅ [App] CallKit通話応答:', callData);
        //     setWasCallAnswered(true);
        //     setIsInCall(true);
        //     try {
        //       await AsyncStorage.setItem('@call_answered', 'true');
        //       await AsyncStorage.setItem('@in_call', 'true');
        //       console.log('💾 [App] 通話応答状態をAsyncStorageに保存');
        //     } catch (error) {
        //       console.error('❌ [App] 通話応答状態保存エラー:', error);
        //     }
        //     if (navigationRef.isReady()) {
        //       console.log('📞 [App] CallKit応答 -> 直接通話画面に遷移');
        //       try {
        //         navigationRef.navigate('AgoraCall' as any, {
        //           channelName: callData.channelName,
        //           receiverName: callData.callerName,
        //           receiverImage: callData.callerImage,
        //           receiverId: callData.callerId,
        //           device_id: callData.device_id,
        //           isIncoming: true,
        //         } as never);
        //         console.log('✅ [App] CallKit応答からの通話画面遷移成功');
        //       } catch (navError) {
        //         console.error('❌ [App] CallKit応答からの画面遷移エラー:', navError);
        //       }
        //     } else {
        //       console.warn('⚠️ [App] ナビゲーションが準備されていません - 遅延実行');
        //       setTimeout(() => {
        //         if (navigationRef.isReady()) {
        //           navigationRef.navigate('AgoraCall' as any, {
        //             channelName: callData.channelName,
        //             callerName: callData.callerName,
        //             callerImage: callData.callerImage,
        //             callerId: callData.callerId,
        //             device_id: callData.device_id,
        //             isReceiver: true,
        //             fromCallKit: true,
        //             answered: true
        //           } as never);
        //         }
        //       }, 500);
        //     }
        //   }
        // ),
        callEventEmitter.addListener(
          'ShowCustomCallScreenAfterCallKitDismissed',
          async (callData) => {
            console.log("call answered")
            setWasCallAnswered(true);
            setIsInCall(true);
            try {
              await AsyncStorage.setItem('@call_answered', 'true');
              await AsyncStorage.setItem('@in_call', 'true');
              // console.log('💾 [App] 通話応答状態をAsyncStorageに保存');
            } catch (error) {
              console.error('❌ [App] 通話応答状態保存エラー:', error);
            }
            if (navigationRef.isReady()) {
              // console.log('📞 [App] CallKit応答 -> 直接通話画面に遷移');
              try {
                navigationRef.navigate('AgoraCall' as any, {
                  channelName: callData.channelName,
                  receiverName: callData.callerName,
                  receiverImage: callData.callerImage,
                  receiverId: callData.callerId,
                  device_id: callData.device_id,
                  isIncoming: true,
                } as never);
                console.log('✅ [App] CallKit応答からの通話画面遷移成功');
              } catch (navError) {
                console.error('❌ [App] CallKit応答からの画面遷移エラー:', navError);
              }
            } else {
              console.warn('⚠️ [App] ナビゲーションが準備されていません - 遅延実行');
              setTimeout(() => {
                if (navigationRef.isReady()) {
                  navigationRef.navigate('AgoraCall' as any, {
                    channelName: callData.channelName,
                    callerName: callData.callerName,
                    callerImage: callData.callerImage,
                    callerId: callData.callerId,
                    device_id: callData.device_id,
                    isReceiver: true,
                    fromCallKit: true,
                    answered: true
                  } as never);
                }
              }, 500);
            }
          }
        ),
        callEventEmitter.addListener(
          'ShowCustomCallScreen',
          async (callData) => {
            setShowIncomingCallBanner(true);
            setIncomingCallInfo(callData);
          }
        ),
        callEventEmitter.addListener(
          'EndCustomCallScreen',
          async () => {
            setShowIncomingCallBanner(false);
            setIncomingCallInfo(null);
          }
        ),
        callEventEmitter.addListener(
          'CallKitCallEnded',
          async (callData) => {
            console.log('📵 [App] CallKit通話終了:', callData);
            setIsInCall(false);
            setWasCallAnswered(false);
            try {
              await AsyncStorage.removeItem('@call_answered');
              await AsyncStorage.removeItem('@in_call');
              console.log('🧹 [App] 通話終了 - AsyncStorageの通話状態をクリア');
            } catch (error) {
              console.error('❌ [App] 通話終了時のAsyncStorageクリアエラー:', error);
            }
          }
        ),
        callEventEmitter.addListener(
          'CallKitCallRejected',
          async (callData) => {
            console.log('🚫 [App] CallKit通話拒否:', callData);
            try {
              console.log('🚫 [App] 通話拒否をサーバーに送信:', {
                callerId: callData.callerId,
                channelName: callData.channelName,
                action: callData.action
              });
              if (callData && callData.callerId) {
                const token = await getToken();
                if (!token) {
                  console.log('❌ [App] トークンなし - 拒否処理スキップ');
                  return;
                }
                const socket = io(SOCKET_HOSTNAME, {
                  extraHeaders: {
                    Authorization: `Bearer ${token}`
                  },
                  transports: ['websocket'],
                  timeout: 5000,
                  reconnection: false
                });
                let eventSent = false;
                socket.on('connect', () => {
                  if (!eventSent) {
                    eventSent = true;
                    socket.emit('call:rejected', {
                      callerId: callData.callerId,
                      receiverId: callData.callerId,
                      channelName: callData.channelName,
                      reason: callData.action === 'timeout' ? 'timeout' : 'rejected'
                    });
                    console.log('📤 [App] call:rejected送信完了');
                  }
                  setTimeout(() => {
                    socket.disconnect();
                    console.log('🔌 [App] Socket切断完了');
                  }, 1000);
                });
                socket.on('connect_error', (error) => {
                  console.log('❌ [App] Socket接続エラー:', error);
                });
                socket.on('disconnect', (reason) => {
                  console.log('🔌 [App] Socket切断:', reason);
                });
                setTimeout(() => {
                  if (!eventSent) {
                    console.log('⏰ [App] 拒否送信タイムアウト');
                    socket.disconnect();
                  }
                }, 5000);
              } else {
                console.log('❌ [App] callDataまたはcallerIdが不正:', callData);
              }
            } catch (error) {
              console.error('❌ [App] 通話拒否通知エラー:', error);
            }
            setIsInCall(false);
            setWasCallAnswered(false);
            try {
              await AsyncStorage.removeItem('@call_answered');
              await AsyncStorage.removeItem('@in_call');
              console.log('🧹 [App] 通話拒否 - AsyncStorageの通話状態をクリア');
            } catch (error) {
              console.error('❌ [App] 通話拒否時のAsyncStorageクリアエラー:', error);
            }
          }
        ),
        callEventEmitter.addListener(
          'VoIPTokenUpdated',
          async (tokenData) => {
            const voipToken = tokenData?.voipToken || tokenData?.token;
            if (!tokenData || !voipToken) {
              return;
            }
            if (lastVoipTokenSent === voipToken) {
              return;
            }
            try {
              await AsyncStorage.setItem('@voip_token', voipToken);
            } catch (storageError) {
              console.error('❌ [App] VoIP Token AsyncStorage保存エラー:', storageError);
            }
            try {
              const userToken = await AsyncStorage.getItem('@user_token');
              console.log('🔧 [App] userToken:', userToken);
              if (userToken && voipToken) {
                const response = await fetch(`${HOSTNAME}auth/update-voip-token`, {
                  method: 'PUT',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${userToken}`,
                  },
                  body: JSON.stringify({
                    voip_token: voipToken,
                  }),
                });
                const result = await response.json();
                if (response.ok) {
                  setLastVoipTokenSent(voipToken);
                  try {
                    const userDataStr = await AsyncStorage.getItem('@user');
                    if (userDataStr) {
                      const userData = JSON.parse(userDataStr);
                      userData.voip_token = voipToken;
                      await AsyncStorage.setItem('@user', JSON.stringify(userData));
                    }
                  } catch (localError) {
                    console.error('❌ [App] ローカルデータ更新エラー:', localError);
                  }
                } else {
                }
              } else {
              }
            } catch (error) {
              console.error('❌ [App] VoIP Token送信エラー:', error);
            }
          }
        )
      ];
    } else {
      // Android: バックグラウンドからの通話起動イベントリスナー
      DeviceEventEmitter.addListener(
        'onIncomingCallFromBackground',
        (data: { isIncomingCall: boolean; callerName: string; callerId: string }) => {
          console.log('📞 バックグラウンドからの通話起動:', data);
          if (data.isIncomingCall) {
            CallKeepService.displayIncomingCall(
              data.callerName,
              '',
              {
                data: {
                  callerName: data.callerName,
                  callerId: data.callerId
                },
                user_id: data.callerId
              }
            );
          }
        }
      );
    }

    const initializeOneSignal = async () => {
      // 重複初期化防止
      if (isOneSignalInitialized) {
        return;
      }
      try {
        const initCount = oneSignalInitCount + 1;
        setOneSignalInitCount(initCount);
        OneSignal.Debug.setLogLevel(LogLevel.Verbose);
        await OneSignal.initialize('9eae7d39-b631-42a9-a5c0-11a7e6d032d1');
        CallKeepService.setup();
        const accepted = await OneSignal.Notifications.requestPermission(false);
        if (accepted) {
          try {
            await OneSignal.User.pushSubscription.optIn();
            await new Promise(resolve => setTimeout(resolve, 2000));
            let playerId = await OneSignal.User.pushSubscription.getIdAsync();
            const pushToken = await OneSignal.User.pushSubscription.getTokenAsync();
            const onesignalId = OneSignal.User.getOnesignalId();
            const isSubscribed = await OneSignal.User.pushSubscription.getOptedInAsync();
            try {
              
              const userToken = await getToken();
              
              const userDataStr = await AsyncStorage.getItem('@user');
              
              if (userToken) {
                
                let userData = null;
                const userDataStr = await AsyncStorage.getItem('@user');
                if (userDataStr) {
                  try {
                    userData = JSON.parse(userDataStr);
                  } catch (parseError) {
                  }
                }
                if (!userData) {
                  try {
                    const userResponse = await fetch(`${HOSTNAME}profile`, {
                      method: 'GET',
                      headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${userToken}`,
                      },
                    });
                    if (userResponse.ok) {
                      const userResult = await userResponse.json();
                      userData = userResult.data;  // user → data に修正
                    } else {
                    }
                  } catch (apiError) {
                  }
                }
                if (userData) {
                    if (Platform.OS === 'ios') {
                      try {
                        const { getVoipToken } = require('./src/utils/CallKeepService');
                        const actualVoipToken = await getVoipToken();
                        console.log('🔧 [App] VoIP Token取得成功:', actualVoipToken);
                        if (actualVoipToken) {
                          const response = await fetch(`${HOSTNAME}auth/update-voip-token`, {
                            method: 'PUT',
                            headers: {
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${userToken}`,
                            },
                            body: JSON.stringify({
                              voip_token: actualVoipToken,
                            }),
                          });
                          const result = await response.json();
                          console.log('🔧 [App] VoIP Token送信成功:', result);
                          if (response.ok) {
                            userData.voip_token = actualVoipToken;
                            await AsyncStorage.setItem('@user', JSON.stringify(userData));
                          } else {
                          }
                        } else {
                        }
                      } catch (voipTokenError) {
                      }
                    }
                } else {
                }
              } else {
              }
            } catch (voipError: any) {
            }
            if (playerId && pushToken) {
              const userDataStr = await AsyncStorage.getItem('@user');
              let userData = null;
              if (userDataStr) {
                userData = JSON.parse(userDataStr);                
                if (userData.device_id !== playerId) {
                  try {
                    const token = await getToken();
                    if (token) {
                      let syncResponse = await fetch(`${HOSTNAME}auth/update-device-id`, {
                        method: 'PUT',
                        headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                          device_id: playerId,
                          phoneNumber: userData.phoneNumber
                        }),
                      });
                      let syncResult = await syncResponse.json();
                      if (syncResponse.ok) {
                        userData.device_id = playerId;
                        await AsyncStorage.setItem('@user', JSON.stringify(userData));
                      } else {
                      }
                    }
                  } catch (syncError) {
                  }
                } else {
                }
              }
              
              // OneSignalの接続状態を確認
              try {
                const subscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
                const isSubscribed = await OneSignal.User.pushSubscription.getOptedInAsync();
                
                if (subscriptionId && isSubscribed) {
                } else {
                }
              } catch (connectionError) {
              }
            } else {
            }
            
          } catch (error) {
          }
        } else {
        }

        setIsOneSignalInitialized(true);
      } catch (error) {
      }
    };

    initializeOneSignal();

    OneSignal.Notifications.addEventListener('permissionChange', (state) => {
    });

    OneSignal.User.pushSubscription.addEventListener('change', (state) => {
      
      // Player IDが変更された場合の処理
      if (state.current?.id && state.current.id !== state.previous?.id) {
        
        const updateDeviceIdOnChange = async () => {
          try {
            const token = await getToken();
            const userDataStr = await AsyncStorage.getItem('@user');
            
            if (token && userDataStr) {
              const userData = JSON.parse(userDataStr);
              
              const response = await fetch(`${HOSTNAME}auth/update-device-id`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                  device_id: state.current.id,
                  phoneNumber: userData.phoneNumber // フォールバック用
                }),
              });
              
              const result = await response.json();
              
              if (response.ok) {
                userData.device_id = state.current.id;
                await AsyncStorage.setItem('@user', JSON.stringify(userData));
              } else {
              }
            }
          } catch (error) {
            console.error('❌ [App] Player ID変更時の更新エラー:', error);
          }
        };
        
        updateDeviceIdOnChange();
      }
    });

    // 全ての通知イベントを監視
    
    // フォアグラウンドでの通知受信処理
    OneSignal.Notifications.addEventListener('foregroundWillDisplay', (event) => {
      
      
      const additionalData = event.notification.additionalData as NotificationData;
      
      // 通話通知の場合
      if (additionalData?.isCall) {
        
        // 🔥 通話通知はOneSignalではなくSocket.ioで処理するため、通知を無効化
        event.preventDefault();
        return;
      } else {
        // 通話以外の通知は通常通り表示
      }
    });

    OneSignal.Debug.setLogLevel(6); 
    
    console.log('✅ OneSignal通知リスナー登録完了');

    OneSignal.Notifications.addEventListener('click', (event) => {
      console.log('=== 通知がクリックされました ===');
      console.log('Clicked notification:', event.notification);
      
      // Check if this is a call notification
      const additionalData = event.notification.additionalData as NotificationData;
      
      setIncomingCallData({
        channelName: additionalData?.data?.channelName || '',
        callerName: additionalData?.data?.callerName || '',
        callerImage: additionalData?.userImage || '',
        callerId: additionalData?.user_id || '',
        device_id: additionalData?.data?.device_id || ''
      })
      
      if (additionalData?.isCall) {
        // CallKeepでネイティブ着信画面を表示
        CallKeepService.displayIncomingCall(
          additionalData.data?.callerName || '不明',
          additionalData.userImage,
          additionalData
        );
        
        // CallKeepイベントハンドラーの設定
        const handleAnswerCall = async (data: any) => {
          console.log('CallKeep答える:', data);
          
          // 電話応答フラグを設定
          setWasCallAnswered(true);
          setIsInCall(true);
          
          CallKeepService.removeEventListener('answerCall');
          CallKeepService.removeEventListener('endCall');
          
          // Socket.ioで応答イベントを送信
          try {
            const token = await getToken();
            const socket = io(SOCKET_HOSTNAME, {
              extraHeaders: {
                Authorization: `Bearer ${token}`
              },
              timeout: 5000
            });

            socket.on('connect', () => {
              console.log('Socket connected for CallKeep accept');
              socket.emit('call:accepted', {
                receiverId: additionalData.user_id,
                channelName: additionalData.data?.channelName
              });
              
              // 送信後すぐに切断
              setTimeout(() => {
                socket.disconnect();
              }, 1000);
            });

            socket.on('connect_error', (error) => {
              console.error('Socket connection error for CallKeep accept:', error);
            });

          } catch (error) {
            console.error('Error sending CallKeep accept:', error);
          }
          
          // 通話画面に移動
          if (navigationRef.isReady()) {
            navigationRef.navigate('AgoraCall', {
              receiverImage: additionalData.userImage || '',
              receiverName: additionalData.data?.callerName || '',
              receiverId: additionalData.user_id || '',
              device_id: additionalData.data?.device_id || '',
              isIncoming: true,
              channelName: additionalData.data?.channelName || '',
              acceptCalling: true
            });
          }
        };

        const handleEndCall = async (data: any) => {
          console.log('CallKeep終了:', data);
          
          // Socket.ioで拒否イベントを送信
          try {
            const token = await getToken();
            const socket = io(SOCKET_HOSTNAME, {
              extraHeaders: {
                Authorization: `Bearer ${token}`
              },
              timeout: 5000
            });

            socket.on('connect', () => {
              console.log('Socket connected for CallKeep reject');
              console.log('🔍 [App] CallKeep拒否送信パラメータ:', {
                callerId: additionalData.user_id
              });
              
              socket.emit('call:rejected', {
                callerId: additionalData.user_id, // 発信者ID
                receiverId: additionalData.user_id, // 発信者に通知するため発信者IDを使用
                channelName: additionalData.data.channelName,
                reason: 'rejected'
              });
              
              // 送信後すぐに切断
              setTimeout(() => {
                socket.disconnect();
              }, 1000);
            });

          } catch (error) {
            console.error('Error sending CallKeep reject:', error);
          }
          
          CallKeepService.removeEventListener('answerCall');
          CallKeepService.removeEventListener('endCall');
        };

        CallKeepService.addEventListener('answerCall', handleAnswerCall);
        CallKeepService.addEventListener('endCall', handleEndCall);
        
        // 正式なCallKeepイベント名も登録
        CallKeepService.removeEventListener('performAnswerCallAction');
        CallKeepService.removeEventListener('performEndCallAction');
        CallKeepService.addEventListener('performAnswerCallAction', handleAnswerCall);
        CallKeepService.addEventListener('performEndCallAction', handleEndCall);
        
        // Initialize socket connection
        const initializeSocket = async () => {
          try {
            const token = await getToken();
            const socket = io(SOCKET_HOSTNAME, {
              extraHeaders: {
                Authorization: `Bearer ${token}`
              },
              reconnection: true,
              reconnectionAttempts: 5,
              reconnectionDelay: 1000
            });

            socket.on('connect', () => {
              
              // Emit call request event
              socket.emit('call:request', {
                receiverId: additionalData.user_id,
                channelName: additionalData.data.channelName,
                callerName: additionalData.data.callerName
              });
              
              
            });

            socket.on('connect_error', (error) => {
              console.error('Socket connection error:', error);
            });

            // Store the call data in a global variable that CallHandler can access
            global.pendingCallData = {
              channelName: additionalData.data.channelName,
              callerName: additionalData.data.callerName,
              callerImage: additionalData.userImage,
              callerId: additionalData.user_id,
              device_id: additionalData.data.device_id
            };
            
            // Wait for app to be fully initialized
            setTimeout(() => {
              console.log('App initialized, CallHandler should be ready to receive call');
              // Clear the pending call data after a reasonable timeout
              setTimeout(() => {
                if (global.pendingCallData) {
                  console.log('Clearing pending call data after timeout');
                  global.pendingCallData = null;
                }
              }, 30000); // Increased timeout to 30 seconds
            }, 2000); // Increased delay to 2 seconds
          } catch (error) {
            console.error('Error initializing socket for call:', error);
          }
        };

        initializeSocket();
      }
    });

    // Or prevent specific events
    CaptureProtection.prevent()
      .then(s => { })
      .catch(e => {
        console.log('error disabled capture :', e);
      });

    // Cleanup
    return () => {
      OneSignal.Notifications.removeEventListener('permissionChange', () => { });
      OneSignal.User.pushSubscription.removeEventListener('change', () => { });
      OneSignal.Notifications.removeEventListener('foregroundWillDisplay', () => { });
      OneSignal.Notifications.removeEventListener('click', () => { });
      subscription.remove();
      if (iosCallKitSubscriptions && iosCallKitSubscriptions.length) {
        iosCallKitSubscriptions.forEach((sub) => sub.remove());
      }
      // No backgroundCallListener to clean up anymore
      console.log('✅ OneSignal リスナークリーンアップ完了');
    };
  }, []);

  useEffect(() => {

    // On mount, proactively check for pending call data from native (file-based)
    const checkPendingCallData = async () => {
      console.log('🎧 CallEventBridge', CallEventBridge);
      if (Platform.OS === 'ios' && CallEventBridge && CallEventBridge.getPendingCallDataFromFile) {
        try {
          const pendingCallData = await CallEventBridge.getPendingCallDataFromFile();
          await handleAcceptBannerCall2(pendingCallData);

        } catch (e) {
          // Ignore
        }
        CallEventBridge.clearPendingCallDataFile();
      }
    };
    checkPendingCallData();

  }, []);

  // バナー着信の応答処理
  const handleAcceptBannerCall = () => {
    console.log('🎧 handleAcceptBannerCall', incomingCallInfo);
    if (!incomingCallInfo) return;
    console.log('🎧 handleAcceptBannerCall2', incomingCallInfo);
    setWasCallAnswered(true);
    setIsInCall(true);
    setShowIncomingCallBanner(false);
    if (navigationRef.isReady()) {
      navigationRef.navigate('AgoraCall', {
        receiverImage: incomingCallInfo.callerImage,
        receiverName: incomingCallInfo.callerName,
        receiverId: incomingCallInfo.callerId,
        device_id: incomingCallInfo.device_id,
        isIncoming: true,
        channelName: incomingCallInfo.channelName,
        acceptCalling: true
      });
    }
    
    setIncomingCallInfo(null);
  };
  const handleAcceptBannerCall2 = async (incomingCallInfo2: any) => {
    console.log('🎧 handleAcceptBannerCall2', incomingCallInfo2);
    if (!incomingCallInfo2) return;

    setWasCallAnswered(true);
    setIsInCall(true);
    setShowIncomingCallBanner(false);
    if (navigationRef.isReady()) {
      const interval = setInterval(() => {
        console.log('🎧 handleAcceptBannerCall2', incomingCallInfo2);
      navigationRef.navigate('AgoraCall', {
        receiverImage: incomingCallInfo2.callerImage,
        receiverName: incomingCallInfo2.callerName,
        receiverId: incomingCallInfo2.callerId,
        device_id: incomingCallInfo2.device_id,
        isIncoming: true,
        channelName: incomingCallInfo2.channelName,
        acceptCalling: true
      });
      }, 1000);
      clearInterval(interval);
    }
    
    setIncomingCallInfo(null);
  };

  // バナー着信の拒否処理
  const handleRejectBannerCall = async () => {
    
    if (incomingCallInfo) {
      try {
        // Socket.ioで拒否イベントを送信
        const token = await getToken();
        const socket = io(SOCKET_HOSTNAME, {
          extraHeaders: {
            Authorization: `Bearer ${token}`
          },
          timeout: 5000
        });

        socket.on('connect', () => {
          socket.emit('call:rejected', {
            callerId: incomingCallInfo.callerId, // 発信者ID
            receiverId: incomingCallInfo.callerId, // 発信者に通知するため発信者IDを使用
            channelName: incomingCallInfo.channelName,
            reason: 'rejected'
          });
          
          // 送信後すぐに切断
          setTimeout(() => {
            socket.disconnect();
          }, 1000);
        });

        socket.on('connect_error', (error) => {
        });

      } catch (error) {
      }
    }
    
    setShowIncomingCallBanner(false);
    setIncomingCallInfo(null);
  };

  // Socket.io着信用のバナー表示関数
  const showSocketIncomingCallBanner = (callInfo: {
    callerName: string;
    callerImage: string;
    channelName: string;
    callerId: string;
    device_id: string;
  }) => {
    setIncomingCallInfo(callInfo);
    setShowIncomingCallBanner(true);
  };

  // バナー着信の非表示処理
  const hideSocketIncomingCallBanner = () => {
    setShowIncomingCallBanner(false);
    setIncomingCallInfo(null);
  };

  // CallKeep通話の終了処理
  const endCallKeepCall = () => {
    CallKeepService.endCall();
  };

  // グローバル関数として登録
  React.useEffect(() => {
    global.showIncomingCallBanner = showSocketIncomingCallBanner;
    global.hideIncomingCallBanner = hideSocketIncomingCallBanner;
    global.endCallKeepCall = endCallKeepCall;
    
         // グローバルCallKeepイベントハンドラーを設定
     const setupGlobalCallKeepHandlers = () => {
       
       const globalAnswerHandler = async (data: any) => {
         
         try {
           const token = await getToken();
           if (!token) {
             return;
           }
           
           const socket = io(SOCKET_HOSTNAME, {
             extraHeaders: {
               Authorization: `Bearer ${token}`
             },
             timeout: 5000
           });

           socket.on('connect', () => {
             // pendingCallDataから情報を取得
             const callData = global.pendingCallData;
             if (callData && callData.callerId && callData.channelName) {
               socket.emit('call:accepted', {
                 receiverId: callData.callerId,
                 channelName: callData.channelName
               });
               
             } else {
             }
             
             setTimeout(() => {
               socket.disconnect();
             }, 1000);
           });

           socket.on('connect_error', (error) => {
           });

         } catch (error) {
         }
         
         // AgoraCall画面に遷移
         try {
           if (navigationRef.isReady()) {
             if (global.pendingCallData) {
               const callData = global.pendingCallData;
               navigationRef.navigate('AgoraCall', {
                 receiverImage: callData.callerImage || '',
                 receiverName: callData.callerName || '',
                 receiverId: callData.callerId || '',
                 device_id: callData.device_id || '',
                 isIncoming: true,
                 channelName: callData.channelName || '',
                 acceptCalling: true
               });
               
               // 遷移後にpendingCallDataをクリア
               global.pendingCallData = null;
             } else {
               // pendingCallDataがない場合はホーム画面に遷移
               navigationRef.navigate('BottomTabs' as never);
             }
           }
         } catch (navError) {
         }
       };
       
       // グローバル関数として登録
       global.handleCallKeepAnswer = globalAnswerHandler;
       
     };
     
     setupGlobalCallKeepHandlers();
    
     return () => {
       global.showIncomingCallBanner = null;
       global.hideIncomingCallBanner = null;
       global.endCallKeepCall = null;
       global.handleCallKeepAnswer = null;
     };
  }, []);
  console.log('🎧 showIncomingCallBanner', showIncomingCallBanner);
  console.log('🎧 incomingCallInfo', incomingCallInfo);
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <CallProvider>
          <UnreadMessageProvider>
            <GestureHandlerRootView style={{ flex: 1, backgroundColor: 'rgba(0, 11, 43, 1)' }}>
              <Navigation />
              {/* フォアグラウンド着信バナー */}
              {showIncomingCallBanner && incomingCallInfo && (
                <IncomingCallBanner
                  callerName={incomingCallInfo.callerName}
                  callerImage={incomingCallInfo.callerImage}
                  onAccept={handleAcceptBannerCall}
                  onReject={handleRejectBannerCall}
                  visible={showIncomingCallBanner}
                />
              )}
              {/* 通話オーバーレイ（PiP機能） */}
              <CallOverlay />
            </GestureHandlerRootView>
          </UnreadMessageProvider>
        </CallProvider>
      </SafeAreaProvider>
    </Provider>
  );
};

export default App;