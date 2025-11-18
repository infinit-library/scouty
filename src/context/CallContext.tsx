import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { createAgoraRtcEngine, IRtcEngine, ChannelProfileType, ClientRoleType, AudioProfileType, AudioScenarioType } from 'react-native-agora';
import { io, Socket } from 'socket.io-client';
import { getToken } from '../redux/slices/userSlice';
import { HOSTNAME, SOCKET_HOSTNAME } from '../../config';
import axios from 'axios';
import Sound from 'react-native-sound';

export interface CallData {
  receiverId: string;
  receiverName: string;
  receiverImage: string;
  channelName: string;
  device_id: string;
  isIncoming?: boolean;
}

interface CallContextState {
  isInCall: boolean;
  isPipMode: boolean;
  callData: CallData | null;
  callDuration: number;
  isMuted: boolean;
  isSpeakerOn: boolean;
  isCallActive: boolean;
  isCallAccepted: boolean;
  remoteUserJoined: boolean;
}

interface CallContextActions {
  startCall: (data: CallData, userId: string) => Promise<void>;
  endCall: () => Promise<void>;
  togglePipMode: () => void;
  toggleMute: () => void;
  toggleSpeaker: () => void;
  acceptCall: () => Promise<void>;
}

type CallContextType = CallContextState & CallContextActions;

const CallContext = createContext<CallContextType | undefined>(undefined);

export const useCallContext = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCallContext must be used within CallProvider');
  }
  return context;
};

const APP_ID = 'b8550e39abd34b71aefef1f5e777ab5c';

function stringToUid(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // State
  const [isInCall, setIsInCall] = useState(false);
  const [isPipMode, setIsPipMode] = useState(false);
  const [callData, setCallData] = useState<CallData | null>(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isCallAccepted, setIsCallAccepted] = useState(false);
  const [remoteUserJoined, setRemoteUserJoined] = useState(false);

  // Refs
  const engineRef = useRef<IRtcEngine | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const ringbackSoundRef = useRef<Sound | null>(null);
  const userIdRef = useRef<string>('');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize ringback sound
  useEffect(() => {
    Sound.setCategory('PlayAndRecord', true);
    
    ringbackSoundRef.current = new Sound('ringback.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('🔊 [SOUND] Failed to load ringback sound:', error);
        return;
      }
      ringbackSoundRef.current?.setNumberOfLoops(-1);
      ringbackSoundRef.current?.setVolume(0.8);
    });

    return () => {
      if (ringbackSoundRef.current) {
        ringbackSoundRef.current.stop(() => {
          ringbackSoundRef.current?.release();
        });
      }
    };
  }, []);

  // Debug: Monitor call state changes
  useEffect(() => {
    console.log('📞 [CALL STATE] isInCall changed:', isInCall);
  }, [isInCall]);

  useEffect(() => {
    console.log('📞 [CALL STATE] callData changed:', callData ? `receiverId: ${callData.receiverId}` : 'null');
  }, [callData]);

  useEffect(() => {
    console.log('📞 [CALL STATE] isPipMode changed:', isPipMode);
  }, [isPipMode]);

  // Call duration timer
  useEffect(() => {
    if (isCallActive && isCallAccepted) {
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isCallActive, isCallAccepted]);

  const startRingbackSound = useCallback(() => {
    if (ringbackSoundRef.current && !callData?.isIncoming && !isCallAccepted && !remoteUserJoined) {
      Sound.setCategory('PlayAndRecord', true);
      ringbackSoundRef.current.play((success) => {
        if (!success) {
          setTimeout(() => {
            if (ringbackSoundRef.current && !callData?.isIncoming && !isCallAccepted && !remoteUserJoined) {
              ringbackSoundRef.current.play();
            }
          }, 500);
        }
      });
    }
  }, [callData?.isIncoming, isCallAccepted, remoteUserJoined]);

  const stopRingbackSound = useCallback(() => {
    if (ringbackSoundRef.current) {
      ringbackSoundRef.current.stop();
    }
  }, []);

  const setupSocket = useCallback(async (data: CallData) => {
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
        console.log('🔌 [SOCKET] Connected');

        if (!data.isIncoming) {
          const remoteUid = stringToUid(data.receiverId);
          socket.emit('call:request', {
            receiverId: data.receiverId,
            channelName: data.channelName,
            callerName: data.receiverName,
            remoteUid: remoteUid,
            userId: userIdRef.current
          });

          setTimeout(() => {
            startRingbackSound();
          }, 1000);
        }
      });

      socket.on('call:accepted', () => {
        console.log('📞 [CALL] Call accepted');
        stopRingbackSound();
        setIsCallAccepted(true);
        setIsCallActive(true);
        setRemoteUserJoined(true);
      });

      socket.on('call:rejected', () => {
        console.log('📞 [CALL] Call rejected');
        stopRingbackSound();
        endCall();
      });

      socket.on('call:ended', () => {
        console.log('📞 [CALL] Call ended');
        stopRingbackSound();
        endCall();
      });

      socket.on('call:failed', () => {
        console.log('📞 [CALL] Call failed');
        stopRingbackSound();
        endCall();
      });

      socketRef.current = socket;
    } catch (error) {
      console.log('🔌 [SOCKET] Setup error:', error);
      Alert.alert('エラー', '通話接続のセットアップに失敗しました');
    }
  }, [startRingbackSound, stopRingbackSound]);

  const generateAgoraToken = useCallback(async (channelName: string, uid: number) => {
    try {
      const token = await getToken();
      const response = await axios.post(`${HOSTNAME}agora/token`, {
        channelName,
        uid,
        role: 1
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        timeout: 10000
      });

      if (!response.data || !response.data.token) {
        throw new Error('Invalid token response from server');
      }

      return response.data.token;
    } catch (error: any) {
      console.log('🎫 [TOKEN] Error:', error.message);
      throw new Error('通話トークンの生成に失敗しました。もう一度お試しください。');
    }
  }, []);

  const initializeAgora = useCallback(async (data: CallData, userId: string) => {
    try {
      const localUid = stringToUid(userId);
      console.log('[AGORA INIT] Joining channel with localUid:', localUid, 'channelName:', data.channelName);

      const engine = createAgoraRtcEngine();
      engine.initialize({ appId: APP_ID });
      
      engine.setChannelProfile(ChannelProfileType.ChannelProfileLiveBroadcasting);
      engine.setClientRole(ClientRoleType.ClientRoleBroadcaster);
      
      const audioResult = engine.enableAudio();
      console.log('🎤 [AUDIO] Audio enabled:', audioResult);

      engine.setEnableSpeakerphone(false);
      engine.setDefaultAudioRouteToSpeakerphone(false);
      
      engine.setAudioProfile(AudioProfileType.AudioProfileDefault, AudioScenarioType.AudioScenarioDefault);
      
      engine.setParameters('{"che.audio.enable_aec": true}');
      engine.setParameters('{"che.audio.enable_ns": true}');
      engine.setParameters('{"che.audio.enable_agc": true}');
      engine.setParameters('{"che.audio.volume_boost_value": 5}');
      
      engine.enableAudioVolumeIndication(1000, 3, true);

      engine.registerEventHandler({
        onJoinChannelSuccess: (connection, elapsed) => {
          console.log('👤 [AGORA] Join channel success', { connection, elapsed });
          setIsCallActive(true);
        },
        onUserJoined: (connection, remoteUid, elapsed) => {
          console.log('👤 [AGORA] Remote user joined', { remoteUid, elapsed });
          setRemoteUserJoined(true);
        },
        onUserOffline: (connection, remoteUid, reason) => {
          console.log('👤 [AGORA] Remote user offline', { remoteUid, reason });
          setRemoteUserJoined(false);
          endCall();
        },
        onError: (err, msg) => {
          console.log('❌ [AGORA] Error:', { err, msg });
          Alert.alert('エラー', '通話中にエラーが発生しました');
        },
      });

      engineRef.current = engine;

      const agoraToken = await generateAgoraToken(data.channelName, localUid);
      const joinResult = engine.joinChannel(agoraToken, data.channelName, localUid, {});
      console.log('[AGORA INIT] Join channel result:', joinResult);

      if (!data.isIncoming) {
        setTimeout(() => {
          startRingbackSound();
        }, 1000);
      }
    } catch (error) {
      console.log('❌ [AGORA] Initialization error:', error);
      Alert.alert('エラー', '通話の初期化に失敗しました。もう一度お試しください。');
    }
  }, [generateAgoraToken, startRingbackSound]);

  const startCall = useCallback(async (data: CallData, userId: string) => {
    try {
      console.log('📞 [CALL] Starting call:', data);
      userIdRef.current = userId;
      
      console.log('📞 [CALL] Setting call state - callData:', data.receiverId, 'isInCall: true');
      setCallData(data);
      setIsInCall(true);
      setIsPipMode(false);
      
      console.log('📞 [CALL] Call state updated, starting socket and agora setup');
      await setupSocket(data);
      
      // 受信側の場合、ネイティブ側で既にAgoraが初期化されているため、
      // React Native側では初期化をスキップし、状態のみ更新
      if (data.isIncoming) {
        console.log('📞 [CALL] Incoming call - using native Agora, setting call active');
        setIsCallActive(true);
        setIsCallAccepted(true);
        setRemoteUserJoined(true);
      } else {
        await initializeAgora(data, userId);
      }
      
      console.log('📞 [CALL] Call initialization complete');
    } catch (error) {
      console.log('❌ [CALL] Start call error:', error);
      Alert.alert('エラー', '通話の開始に失敗しました');
      setIsInCall(false);
      setCallData(null);
    }
  }, [setupSocket, initializeAgora]);

  const endCall = useCallback(async () => {
    try {
      console.log('📞 [CALL] Ending call...');
      stopRingbackSound();

      // 受信側の場合、ネイティブ側でAgoraを管理しているため、React Native側では解放しない
      if (engineRef.current && !callData?.isIncoming) {
        engineRef.current.leaveChannel();
        engineRef.current.release();
        engineRef.current = null;
      } else if (callData?.isIncoming) {
        console.log('📞 [CALL] Incoming call end - native will handle Agora cleanup');
      }

      if (socketRef.current) {
        if (callData && !callData.isIncoming && !isCallAccepted) {
          const remoteUid = stringToUid(callData.receiverId);
          socketRef.current.emit('call:cancelled', { 
            receiverId: callData.receiverId,
            remoteUid 
          });
        } else if (callData) {
          const remoteUid = stringToUid(callData.receiverId);
          socketRef.current.emit('call:ended', { 
            receiverId: callData.receiverId,
            channelName: callData.channelName,
            duration: callDuration,
            remoteUid: remoteUid,
            callerId: userIdRef.current
          });
        }
        
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      setIsInCall(false);
      setIsPipMode(false);
      setCallData(null);
      setCallDuration(0);
      setIsMuted(false);
      setIsSpeakerOn(false);
      setIsCallActive(false);
      setIsCallAccepted(false);
      setRemoteUserJoined(false);
    } catch (error) {
      console.log('❌ [CALL] End call error:', error);
    }
  }, [stopRingbackSound, callData, isCallAccepted, callDuration]);

  const acceptCall = useCallback(async () => {
    try {
      if (!callData) return;

      console.log('[CALL ACCEPT] Accepting call');
      
      if (socketRef.current) {
        socketRef.current.emit('call:accepted', {
          receiverId: callData.receiverId,
          channelName: callData.channelName
        });
      }
      
      setIsCallActive(true);
      setIsCallAccepted(true);
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      await initializeAgora(callData, userIdRef.current);
    } catch (error) {
      console.log('❌ [CALL] Accept error:', error);
      Alert.alert('エラー', '通話の受諾に失敗しました');
    }
  }, [callData, initializeAgora]);

  const togglePipMode = useCallback(() => {
    setIsPipMode(prev => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    try {
      if (engineRef.current) {
        const newMuteState = !isMuted;
        engineRef.current.muteLocalAudioStream(newMuteState);
        setIsMuted(newMuteState);
        console.log('🎤 [MUTE] Toggle:', newMuteState);
      }
    } catch (error) {
      console.log('❌ [MUTE] Error:', error);
    }
  }, [isMuted]);

  const toggleSpeaker = useCallback(() => {
    try {
      if (engineRef.current) {
        const newSpeakerState = !isSpeakerOn;
        engineRef.current.setEnableSpeakerphone(newSpeakerState);
        engineRef.current.setDefaultAudioRouteToSpeakerphone(newSpeakerState);
        setIsSpeakerOn(newSpeakerState);
        console.log('🔊 [SPEAKER] Toggle:', newSpeakerState);
      }
    } catch (error) {
      console.log('❌ [SPEAKER] Error:', error);
    }
  }, [isSpeakerOn]);

  const value: CallContextType = {
    // State
    isInCall,
    isPipMode,
    callData,
    callDuration,
    isMuted,
    isSpeakerOn,
    isCallActive,
    isCallAccepted,
    remoteUserJoined,
    // Actions
    startCall,
    endCall,
    togglePipMode,
    toggleMute,
    toggleSpeaker,
    acceptCall,
  };

  return (
    <CallContext.Provider value={value}>
      {children}
    </CallContext.Provider>
  );
};
