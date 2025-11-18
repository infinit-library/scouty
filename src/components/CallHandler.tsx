import React, { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getToken } from '../redux/slices/userSlice';
import { SOCKET_HOSTNAME } from '../../config';
import IncomingCall from './IncomingCall';
import { navigate, navigationRef } from '../navigation/NavigationService';
import { AppState, AppStateStatus } from 'react-native';
import CallKeepService from '../utils/CallKeepService';
import { processProfileImageUrl } from '../utils/cleanImageUrl';
import { ensureNativeSocketConnection, checkNativeSocketConnection } from '../utils/localStorage';

// グローバル変数でバナー表示関数を保持
declare global {
    var showIncomingCallBanner: ((callInfo: any) => void) | null;
}

interface CallData {
    channelName: string;
    callerName: string;
    callerImage: string;
    callerId: string;
    device_id: string;
}

// Add type declaration for global variable
declare global {
    var pendingCallData: {
        channelName?: string;
        callerName?: string;
        callerImage?: string;
        callerId?: string;
        device_id?: string;
    } | null;
    var hideIncomingCallBanner: (() => void) | null;
    var endCallKeepCall: (() => void) | null;
}

// Initialize global variable
global.pendingCallData = null;

// Singleton socket instance
let socketInstance: Socket | null = null;

const CallHandler = () => {
    const [incomingCall, setIncomingCall] = useState<CallData | null>(null);
    const [appState, setAppState] = useState(AppState.currentState);
    const [isConnecting, setIsConnecting] = useState(false);
    const pendingCallRef = useRef<CallData | null>(null);
    const socketConnectedRef = useRef(false);
    const mountedRef = useRef(false);
    const socketInitializedRef = useRef(false);
    const originalCallDataRef = useRef<CallData | null>(null);

    useEffect(() => {
        if (mountedRef.current) return;
        mountedRef.current = true;
        
        const subscription = AppState.addEventListener('change', handleAppStateChange);
        
        // Initialize socket connection
        if (!socketInitializedRef.current) {
            initializeSocket();
            socketInitializedRef.current = true;
        }
        
        return () => {
            subscription.remove();
            mountedRef.current = false;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const initializeSocket = async () => {
        if (isConnecting) return;
        setIsConnecting(true);
        
        try {
            const token = await getToken();
            
            // Use existing socket if available
            if (socketInstance && socketInstance.connected) {
                socketConnectedRef.current = true;
                return;
            }

            // Create new socket if none exists
            socketInstance = io(SOCKET_HOSTNAME, {
                extraHeaders: {
                    Authorization: `Bearer ${token}`
                },
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
                timeout: 10000,
                transports: ['websocket', 'polling'],
                forceNew: true
            });

            socketInstance.on('connect', () => {
                socketConnectedRef.current = true;
                // If we have original call data, restore it
                if (originalCallDataRef.current) {
                    setIncomingCall(originalCallDataRef.current);
                }
            });

            socketInstance.on('connect_error', (_error) => {
                socketConnectedRef.current = false;
            });

            socketInstance.on('disconnect', (_reason) => {
                socketConnectedRef.current = false;
            });

            socketInstance.on('call-request', (data: CallData) => {
                if (socketConnectedRef.current) {
                    console.log("call-request", data);
                    // Only update call data if we don't have original call data
                    if (!originalCallDataRef.current) {
                        originalCallDataRef.current = data;
                        
                        // アプリ状態と認証状態によって表示方法を分岐
                        const checkAuthAndShowCall = async () => {
                            try {
                                const token = await getToken();
                                const isAuthenticated = !!token;
                                const isAppActive = AppState.currentState === 'active';
                                
                                // 現在の画面名を取得
                                const currentRouteName = navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : '';
                                
                                console.log('Socket.io着信UI判定:', { isAuthenticated, isAppActive, currentRouteName });
                                
                                // 🔥 最優先: バックグラウンドの場合はCallKeepを使用
                                if (!isAppActive) {
                                    console.log('バックグラウンド状態のためCallKeepを使用');
                                    
                                    // グローバル変数に通話データを設定
                                    global.pendingCallData = {
                                        channelName: data.channelName || '',
                                        callerName: data.callerName || '不明',
                                        callerImage: processProfileImageUrl(data.callerImage, 'CallHandler-CallKeep') || '',
                                        callerId: data.callerId || '',
                                        device_id: data.device_id || ''
                                    };
                                    
                                    console.log('🎯 pendingCallData設定完了:', global.pendingCallData);
                                    
                                    CallKeepService.displayIncomingCall(
                                        data.callerName || '不明',
                                        processProfileImageUrl(data.callerImage, 'CallHandler-CallKeep') || '',
                                        data
                                    );
                                }
                                // フォアグラウンドの場合 - 認証状態に関係なく統一的に処理
                                else if (isAuthenticated) {
                                    console.log('フォアグラウンド + 認証済みのためバナー表示');
                                    
                                    // グローバル関数経由でバナー表示
                                    if (global.showIncomingCallBanner) {
                                        global.showIncomingCallBanner({
                                            callerName: data.callerName || '不明',
                                            callerImage: processProfileImageUrl(data.callerImage, 'CallHandler-Banner') || '',
                                            channelName: data.channelName || '',
                                            callerId: data.callerId || '',
                                            device_id: data.device_id || ''
                                        });
                                    } else {
                                        // フォールバック: 全画面表示
                                        console.log('バナー表示関数が利用できないため全画面表示に切替');
                                        setIncomingCall(data);
                                    }
                                } else {
                                    // フォアグラウンドだが未認証の場合は全画面表示
                                    console.log('フォアグラウンド + 未認証のため全画面表示');
                                    setIncomingCall(data);
                                }
                            } catch (error) {
                                console.error('Socket.io着信処理エラー:', error);
                                // エラー時は全画面表示をフォールバック
                                setIncomingCall(data);
                            }
                        };
                        
                        checkAuthAndShowCall();
                    }
                } else {
                    pendingCallRef.current = data;
                }
            });

            socketInstance.on('call:cancelled', () => {
                console.log('Received call:cancelled event');
                
                // バナー表示中の場合はバナーを非表示にする
                if (global.hideIncomingCallBanner) {
                    global.hideIncomingCallBanner();
                }
                
                // CallKeep使用中の場合は通話を終了
                if (global.endCallKeepCall) {
                    global.endCallKeepCall();
                }
                
                // グローバル通話データをクリア
                global.pendingCallData = null;
                console.log('🎯 pendingCallDataクリア完了');
                
                setIncomingCall(null);
                pendingCallRef.current = null;
                originalCallDataRef.current = null;
            });

        } catch (error) {
            socketConnectedRef.current = false;
        } finally {
            setIsConnecting(false);
        }
    };

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
        if (appState.match(/inactive|background/) && nextAppState === 'active') {
            if (originalCallDataRef.current) {
                setIncomingCall(originalCallDataRef.current);
            }
            initializeSocket();
        }
        setAppState(nextAppState);
    };

    const handleAcceptCall = () => {
        if (incomingCall && socketInstance) {
            console.log('✅ [CallHandler] 通話受諾パラメータ:', {
                callerId: incomingCall.callerId,
                channelName: incomingCall.channelName
            });
            
            socketInstance.emit('call:accepted', {
                receiverId: incomingCall.callerId,
                channelName: incomingCall.channelName
            });
            navigate('AgoraCall', {
                receiverImage: incomingCall.callerImage,
                receiverName: incomingCall.callerName,
                receiverId: incomingCall.callerId,
                device_id: incomingCall.device_id,
                isIncoming: true,
                channelName: incomingCall.channelName,
                acceptCalling: true
            });
            setIncomingCall(null);
            originalCallDataRef.current = null;
        }
    };

    const handleRejectCall = () => {
        if (incomingCall && socketInstance) {
            console.log('🔍 [CallHandler] 拒否送信パラメータ:', {
                callerId: incomingCall.callerId,
                channelName: incomingCall.channelName
            });
            
            socketInstance.emit('call:rejected', {
                callerId: incomingCall.callerId, // 発信者ID
                receiverId: incomingCall.callerId, // 発信者に通知するため発信者IDを使用
                channelName: incomingCall.channelName,
                reason: 'rejected'
            });
            setIncomingCall(null);
            originalCallDataRef.current = null;
        }
    };

    return incomingCall ? (
        <IncomingCall
            callerName={incomingCall.callerName}
            callerImage={incomingCall.callerImage}
            channelName={incomingCall.channelName}
            receiverId={incomingCall.callerId}
            device_id={incomingCall.device_id}
            onAccept={handleAcceptCall}
            onReject={handleRejectCall}
        />
    ) : null;
};

export default CallHandler;