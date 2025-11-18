import React, { useEffect, useState, useRef } from 'react';
import { Alert, Image, ImageBackground, ImageSourcePropType, NativeModules, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { check, PERMISSIONS, request, RESULTS } from 'react-native-permissions';
import { micPermissionState } from '../../../App';
import Sound from 'react-native-sound';
import { colors } from '../../constants/colors';
import { images } from '../../constants/images';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { LogFilterType,createAgoraRtcEngine, ClientRoleType, ChannelProfileType, IRtcEngine, AudioScenarioType, AudioProfileType } from 'react-native-agora';
import { io, Socket } from 'socket.io-client';
import { getToken } from '../../redux/slices/userSlice';
import { HOSTNAME, SOCKET_HOSTNAME } from '../../../config';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { processProfileImageUrl } from '../../utils/cleanImageUrl';
const { CallEventBridge } = NativeModules;
interface AgoraCallRouteParams {
    receiverImage: string;
    receiverName: string;
    receiverId: string;
    device_id: string;
    isIncoming?: boolean;
    channelName?: string;
    acceptCalling?: string;
}
type RootStackParamList = {
    login: undefined;
    Memo: { login: boolean };
    main: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

const AgoraCall = () => {
    const route = useRoute<RouteProp<Record<string, AgoraCallRouteParams>, string>>();

    const { receiverImage, receiverName, receiverId, device_id: _device_id, isIncoming = false, channelName: existingChannelName, acceptCalling: _acceptCalling } = route.params;
    const profileImageUrl = processProfileImageUrl(receiverImage, 'AgoraCall')
    const [permissionsGranted, setPermissionsGranted] = useState(false);
    const [callDuration, setCallDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isSpeakerOn, setIsSpeakerOn] = useState(false);
    const [isCallActive, setIsCallActive] = useState(false);
    const [isCallAccepted, setIsCallAccepted] = useState(false);
    const [isCaller] = useState(!isIncoming);
    const [remoteUserJoined, setRemoteUserJoined] = useState(false);
    const [isInChannel, setIsInChannel] = useState(false);
    const [audioState, setAudioState] = useState<{
        localAudioEnabled: boolean;
        remoteAudioEnabled: boolean;
        localVolume: number;
        remoteVolume: number;
        audioLevel: number;
    }>({
        localAudioEnabled: false,
        remoteAudioEnabled: false,
        localVolume: 0,
        remoteVolume: 0,
        audioLevel: 0
    });
    const [lastSpeakers, setLastSpeakers] = useState<any[]>([]); // For debug
    
    const navigation = useNavigation<NavigationProp>();
    const engineRef = useRef<IRtcEngine | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const ringbackSoundRef = useRef<Sound | null>(null);
    const [isSocketConnected, setIsSocketConnected] = useState(false);
    const appId = 'b8550e39abd34b71aefef1f5e777ab5c';
    const user = useSelector((state: any) => state.user);

    const channelName = existingChannelName || `call-${user.user._id}`;
    function stringToUid(str: string) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash);
    }

    const localUid = user?.user?._id ? stringToUid(user.user._id) : Math.floor(Math.random() * 1000000);
    const remoteUid = receiverId ? stringToUid(receiverId) : Math.floor(Math.random() * 1000000);
    useEffect(() => {
       
        Sound.setCategory('PlayAndRecord', true);
        
        ringbackSoundRef.current = new Sound('ringback.mp3', Sound.MAIN_BUNDLE, (error) => {
            if (error) {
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

    const startRingbackSound = () => {
       
        
        if (ringbackSoundRef.current && isCaller && !isCallAccepted && !remoteUserJoined) {
            Sound.setCategory('PlayAndRecord', true);
            
            ringbackSoundRef.current.play((success) => {
                if (success) {
                } else {
                    setTimeout(() => {
                        if (ringbackSoundRef.current && isCaller && !isCallAccepted && !remoteUserJoined) {
                            ringbackSoundRef.current.play();
                        }
                    }, 500);
                }
            });
        } else {
           
        }
    };

    const stopRingbackSound = () => {
       
        
        if (ringbackSoundRef.current) {
            ringbackSoundRef.current.stop(() => {
               
            });
        } else {
           
        }
    };

    useEffect(() => {
        setupSocket();
        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    const setupSocket = async () => {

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
               
                setIsSocketConnected(true);

                if (!isIncoming) {
                    socket.emit('call:request', {
                        receiverId,
                        channelName: channelName,
                        callerName: receiverName,
                        remoteUid: remoteUid,
                        userId: user?.user?._id
                    });
                    
                    
                    // Start ringback sound for outgoing calls
                    setTimeout(() => {
                        if (isCaller && !isCallAccepted && !remoteUserJoined) {
                            console.log('🔊 [DEBUG] Starting ringback sound for outgoing call');
                            startRingbackSound();
                        }
                    }, 1000);
                }
            });

            socket.on('connect_error', (_error) => {
                setIsSocketConnected(false);
            });

            socket.on('disconnect', (reason) => {
                console.log('🔌 [DEBUG] [SOCKET] Disconnected:', reason);
                setIsSocketConnected(false);
            });

            socket.on('error', (error) => {
                console.log('🔌 [DEBUG] [SOCKET] Error:', error);
                Alert.alert('Connection Error kjdaksd', error);
            });

            socket.on('call:accepted', (data) => {
                console.log('📞 [DEBUG] [CALL] call:accepted event received', data);
                // Only handle this event if we are the caller (not the receiver)
                    console.log('🔇 [DEBUG] Stopping ringback sound - call accepted');
                    stopRingbackSound();
                    setIsCallAccepted(true);
                    setIsCallActive(true);
                    setRemoteUserJoined(true);
                    stopRingbackSound();
                    setAudioState(prev => ({ ...prev, remoteAudioEnabled: true }));
            });

            socket.on('call:rejected', (data) => {
                console.log('📞 [DEBUG] [CALL] call:rejected event received', data?.reason || 'unknown');
                // Only handle this event if we are the caller (not the receiver)
                
                    stopRingbackSound();
                    setCallDuration(0); // Reset call duration
                    endCall();
                
            });

            socket.on('call:ended', () => {
                console.log('📞 [DEBUG] [CALL] call:ended event received');
                stopRingbackSound();
                setIsInChannel(false);
                endCall();
                setCallDuration(0); // Reset call duration
                if (engineRef.current) {
                    engineRef.current.leaveChannel();
                    engineRef.current.release();
                }
                if (socketRef.current) {
                    socketRef.current.disconnect();
                }
                navigation.goBack();
                navigation.goBack();
            });

            socket.on('call:failed', (data) => {
                console.log('📞 [DEBUG] [CALL] call:failed event received', data);
                stopRingbackSound();
                setIsInChannel(false);
                setCallDuration(0); // Reset call duration
                if (engineRef.current) {
                    engineRef.current.leaveChannel();
                    engineRef.current.release();
                }
                if (socketRef.current) {
                    socketRef.current.disconnect();
                }
                navigation.goBack();
                navigation.goBack();
            });

            socketRef.current = socket;
        } catch (error) {
            console.log('🔌 [DEBUG] [SOCKET] Setup error:', error);
            Alert.alert('Error', 'Failed to setup call connection');
        }
    };

    const generateAgoraToken = async () => {
        try {
            if (!channelName) {
                throw new Error('Channel name is required for token generation');
            }
            
            const token = await getToken();
            // Use localUid for the current user
            console.log('🔄 [DEBUG] isIncoming', isIncoming);
            const uidToJoin =  localUid 
            console.log('🔄 [DEBUG] uidToJoin', uidToJoin);
            const response = await axios.post(`${HOSTNAME}agora/token`, {
                channelName,
                uid: uidToJoin,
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

            // console.log('🎫 [TOKEN] Generated successfully');
            return response.data.token;
        } catch (error: any) {
            console.log('🎫 [TOKEN] Error:', error.message);
            throw new Error('Failed to generate call token. Please try again.');
        }
    };

    const initializeAgora = async () => {
        try {
            console.log('[AGORA INIT] Joining channel with localUid:',  localUid, 'channelName:', channelName);
           
            // �� FIXED: Check if we're transitioning from CallKit and wait if needed
            const isTransitioning = await AsyncStorage.getItem('audioSessionTransitioning');
            if (isTransitioning === 'true') {
                console.log('🎤 [AUDIO] Waiting for audio session transition to complete...');
                await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
            }
            
            // 🔥 FIXED: Check if CallKit audio is still active and wait if needed
            const callKitAudioActive = await AsyncStorage.getItem('callKitAudioActive');
            if (callKitAudioActive === 'true') {
                console.log('🎤 [AUDIO] CallKit audio still active, waiting for deactivation...');
                await new Promise(resolve => setTimeout(resolve, 1500)); // Wait 1.5 seconds
            }
           
            const engine = createAgoraRtcEngine();
            
            engine.initialize({ appId }); 
            
            engine.setChannelProfile(ChannelProfileType.ChannelProfileLiveBroadcasting);
            engine.setClientRole(ClientRoleType.ClientRoleBroadcaster);
            engine.setLogFilter(LogFilterType.LogFilterDebug);

            // Enable audio with detailed logging       
            const audioResult = engine.enableAudio();
            console.log('🎤 [AUDIO] Audio enabled:', audioResult);
           
            
            // Audio configuration
            engine.setEnableSpeakerphone(false);
            engine.setDefaultAudioRouteToSpeakerphone(false);
            
            // Set audio profile for voice calls
            engine.setAudioProfile(AudioProfileType.AudioProfileDefault, AudioScenarioType.AudioScenarioDefault);
            
            // Audio processing settings
            engine.setParameters('{"che.audio.enable_aec": true}');
            engine.setParameters('{"che.audio.enable_ns": true}');
            engine.setParameters('{"che.audio.enable_agc": true}');
            engine.setParameters('{"che.audio.volume_boost_value": 5}');
            
            // Enable audio volume indication
            const volumeResult = engine.enableAudioVolumeIndication(1000, 3, true);
            console.log('🎤 [AUDIO] Volume indication enabled:', volumeResult);

            // Set up comprehensive event handlers
            engine.registerEventHandler({
                onJoinChannelSuccess: (connection, elapsed) => {
                    console.log('👤 [DEBUG] onJoinChannelSuccess', { connection, elapsed });
                    setIsCallActive(true);
                    setIsInChannel(true);
                    setAudioState(prev => ({ ...prev, localAudioEnabled: true }));
                },
                onUserJoined: (connection, remoteUid, elapsed) => {
                    console.log('👤 [DEBUG] Remote user joined channel', { remoteUid, elapsed });
                    setRemoteUserJoined(true);
                    setAudioState(prev => ({ ...prev, remoteAudioEnabled: true }));
                    console.log('👤 [DEBUG] Remote user joined channel', { remoteUid, elapsed });
                },
                onUserOffline: (_connection, _remoteUid, _reason) => {
                    console.log('👤 [DEBUG] Remote user offline');
                    setRemoteUserJoined(false);
                    setIsInChannel(false);
                    setCallDuration(0); // Reset call duration
                    setAudioState(prev => ({ ...prev, remoteAudioEnabled: false }));
                    endCall();
                },
                onError: (err, msg) => {
                    console.log('🎤 [DEBUG] [AGORA] Error:', { err, msg });
                    Alert.alert('Error', 'An error occurred during the call');
                },
                onUserInfoUpdated: (uid: number, userInfo: any) => {
                    console.log('👤 [DEBUG] onUserInfoUpdated', { uid, userInfo });
                    // Handle user info updates here if needed
                },
                onAudioVolumeIndication: (_connection: any, speakers: any[], _speakerNumber: number, totalVolume: number) => {
                    console.log('🎤 [AUDIO VOLUME] Speakers detected:', speakers.length);
                    console.log('🎤 [AUDIO VOLUME] Total volume:', totalVolume);
                    console.log('🎤 [AUDIO VOLUME] All speakers:', speakers.map(s => ({ uid: s.uid, volume: s.volume, vad: s.vad })));
                    
                    setLastSpeakers(speakers); // For debug UI
                    if (speakers && Array.isArray(speakers) && speakers.length > 0) {
                        const localSpeaker = speakers.find((s: any) => s.uid === localUid || s.uid === 0);
                        const remoteSpeaker = speakers.find((s: any) => s.uid !== localUid && s.uid !== 0);
                        const specificRemoteSpeaker = speakers.find((s: any) => s.uid === localUid);
                        const finalRemoteSpeaker = specificRemoteSpeaker || remoteSpeaker;
                        
                        setAudioState(prev => ({
                            ...prev,
                            localVolume: localSpeaker?.volume || 0,
                            remoteVolume: finalRemoteSpeaker?.volume || 0,
                            audioLevel: totalVolume
                        }));
                    } else {
                        console.log('🎤 [AUDIO VOLUME] No speakers detected');
                        setAudioState(prev => ({
                            ...prev,
                            localVolume: 0,
                            remoteVolume: 0,
                            audioLevel: totalVolume
                        }));
                    }
                },
                onRemoteAudioStateChanged: (_connection: any, remoteUid: number, state: number, reason: number, elapsed: number) => {
                    console.log('🔊 [REMOTE AUDIO] State changed:', { remoteUid, state, reason, elapsed });
                    
                    if (state === 3) { 
                        console.log('🔊 [REMOTE AUDIO] Remote audio is playing');
                        setAudioState(prev => ({ ...prev, remoteAudioEnabled: true }));
                    } else if (state === 0 || state === 4) { 
                        console.log('🔊 [REMOTE AUDIO] Remote audio stopped/failed');
                        setAudioState(prev => ({ ...prev, remoteAudioEnabled: false }));
                    }
                },
                onLocalAudioStateChanged: (_connection: any, state: number, _reason: number) => {
                    console.log('🎤 [LOCAL AUDIO] State changed:', { state, reason: _reason });
                   
                    if (state === 1) { 
                        console.log('🎤 [LOCAL AUDIO] Local audio is recording');
                        setAudioState(prev => ({ ...prev, localAudioEnabled: true }));
                    } else if (state === 0 || state === 3) { 
                        console.log('🎤 [LOCAL AUDIO] Local audio stopped/failed');
                        setAudioState(prev => ({ ...prev, localAudioEnabled: false }));
                    }
                },
                onConnectionStateChanged: (state, reason) => {
                    if (typeof state === 'number') {
                       
                    } else {
                       
                    }
                },
                onNetworkQuality: (uid, txQuality, rxQuality) => {
                   
                }
            });

            engineRef.current = engine;
            // Join the channel with localUid
            const agoraToken = await generateAgoraToken();
            if (!agoraToken || typeof agoraToken !== 'string' || agoraToken.length < 10) {
               
                Alert.alert('Error', 'Invalid Agora token. Please check token generation.');
                return;
            }

            const uidToJoin = isIncoming ? localUid : localUid;
            console.log('[AGORA] Joining channel', channelName, 'with UID', uidToJoin);
            const joinResult = engine.joinChannel(agoraToken, channelName, uidToJoin, {});
            console.log('[AGORA INIT] Join channel result:', joinResult);
        } catch (error) {
            console.log('🎤 [DEBUG] [AGORA] Initialization error:', error);
            Alert.alert('Error', 'Failed to initialize call. Please try again.');
        }
    };

    const joinChannel = async () => {
        try {
            if (engineRef.current) {
                if (isInChannel) {
                    // console.log('🎤 [AGORA] Already in channel, skipping join');
                    return;
                }
                
                // Validate channelName
                if (!channelName) {
                    console.log('🎤 [AGORA] No channel name provided');
                    Alert.alert(
                        'Connection Error',
                        'Invalid call channel. Please try again.',
                        [{ text: 'OK', onPress: () => navigation.goBack() }]
                    );
                    return;
                }
                
                let token;
                try {
                    token = await generateAgoraToken();
                } catch (tokenError) {
                    console.log('🎫 [TOKEN] Error:', tokenError);
                    Alert.alert(
                        'Connection Error',
                        'Unable to establish call connection. Please try again.',
                        [{ text: 'OK', onPress: () => navigation.goBack() }]
                    );
                    return;
                }

                // console.log('🎤 [AGORA] Joining channel:', channelName);
                const result = await engineRef.current.joinChannel(token, channelName, localUid, {});
                // console.log('🎤 [AGORA] Join channel result:', result);
                
                if (result !== 0) {
                    console.log('🎤 [AGORA] Join failed with error code:', result);
                } else {
                    console.log('🎤 [AGORA] Successfully joined channel');
                }

                if (isCaller && !isCallAccepted) {
                    setTimeout(() => {
                        startRingbackSound();
                    }, 1000);
                }
            }
        } catch (error) {
            console.log('🎤 [AGORA] Join channel error:', error);
            Alert.alert(
                'Connection Error',
                'Failed to join call. Please try again.',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
        }
    };


    const sendCallEvent = (event: string, data: any) => {
        if (!socketRef.current || !isSocketConnected) {
            if (event === 'call:ended') {
                if (engineRef.current) {
                    engineRef.current.leaveChannel();
                    engineRef.current.release();
                }
                navigation.goBack();
                navigation.goBack();
                return;
            }
            return;
        }
        try {
            // Ensure channelName is included in data if not already present
            if (event.includes('call:') && !data.channelName && channelName) {
                data.channelName = channelName;
            }
            
            // console.log('🔌 [SOCKET] Sending event:', event, data);
            socketRef.current.emit(event, data);
        } catch (error) {
            console.log('🔌 [SOCKET] Event error:', error);
        }
    };
    useEffect(() => {
        if (isIncoming && isSocketConnected) {
            console.log('[CALL ACCEPT] Auto Accepting call with UID:', localUid, 'channelName:', channelName);
            acceptCall();
        }
    }, [isIncoming, isSocketConnected]);

    const acceptCall = async () => {
        try {
            console.log('[CALL ACCEPT] Accepting call with UID:', localUid, 'channelName:', channelName);
            sendCallEvent('call:accepted', {
                receiverId,
                channelName: channelName
            });
            
            setIsCallActive(true);
            setIsCallAccepted(true);
            
            // 🔥 FIXED: Add delay before initializing Agora to ensure proper audio session transition
            if (!engineRef.current && !isInChannel) {
                console.log('📞 [DEBUG] [CALL] Waiting for audio session transition before initializing Agora');
                await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
                console.log('📞 [DEBUG] [CALL] Initializing Agora after acceptCall');
                await initializeAgora();
            }
        } catch (error) {
            console.log('📞 [DEBUG] [CALL] Accept error:', error);
            Alert.alert('Error', 'Failed to accept call. Please try again.');
        }
    };

    const endCall = async () => {
        try {
            // console.log('📞 [CALL] Ending call...');
            stopRingbackSound();
            setIsInChannel(false);
            setCallDuration(0); // Reset call duration
            navigation.reset({
                index: 0,
                routes: [{ name: 'main' }],
              })
            CallEventBridge.clearPendingCallDataFile();
            if (engineRef.current) {
                engineRef.current.leaveChannel();
                engineRef.current.release();
            }
            
            if (isCaller && !isCallAccepted) {
                sendCallEvent('call:cancelled', { receiverId,remoteUid });
            } else {
                sendCallEvent('call:ended', { 
                    receiverId, 
                    channelName: channelName,
                    duration: callDuration ,
                    remoteUid: remoteUid,
                    callerId: user?.user?._id
                });
            }
            
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
            
            setTimeout(() => {
                navigation.goBack();
                navigation.goBack();
            }, 500);
        } catch (error) {
            console.log('📞 [CALL] End call error:', error);
        }
    };

    const toggleMute = async () => {
        try {
            if (engineRef.current) {
                const newMuteState = !isMuted;
                const result = engineRef.current.muteLocalAudioStream(newMuteState);
                console.log('🎤 [MUTE] Toggle result:', result, 'New mute state:', newMuteState);
                setIsMuted(newMuteState);
            }
        } catch (error) {
            console.log('🎤 [MUTE] Error:', error);
        }
    };

    const toggleSpeaker = async () => {
        try {
            if (engineRef.current) {
                const newSpeakerState = !isSpeakerOn;
                engineRef.current.setEnableSpeakerphone(newSpeakerState);
                engineRef.current.setDefaultAudioRouteToSpeakerphone(newSpeakerState);
                console.log('🔊 [SPEAKER] Toggle result:', 'New speaker state:', newSpeakerState);
                setIsSpeakerOn(newSpeakerState);
            }
        } catch (error) {
            console.log('🔊 [SPEAKER] Error:', error);
        }
    };

    const requestPermissions = async () => {
        try {
            if (Platform.OS === 'android') {
                micPermissionState.setIsRequesting(true);
                const micPermission = await request(PERMISSIONS.ANDROID.RECORD_AUDIO);
                setTimeout(() => {
                    micPermissionState.setIsRequesting(false);
                }, 1000);
                
                if (micPermission === RESULTS.GRANTED) {
                    // console.log('🎤 [PERMISSION] Android microphone granted');
                    setPermissionsGranted(true);
                    if (!isIncoming) {
                        initializeAgora();
                    }
                } else {
                    // console.log('🎤 [PERMISSION] Android microphone denied');
                    Alert.alert(
                        'Permission Required',
                        'Microphone permission is required for voice calls.',
                        [{ text: 'OK' }]
                    );
                }
            } else if (Platform.OS === 'ios') {
                const micStatus = await check(PERMISSIONS.IOS.MICROPHONE);
                if (micStatus === RESULTS.GRANTED) {
                    // console.log('🎤 [PERMISSION] iOS microphone already granted');
                    setPermissionsGranted(true);
                    if (!isIncoming) {
                        initializeAgora();
                    }
                    return;
                }
                
                micPermissionState.setIsRequesting(true);
                const micPermission = await request(PERMISSIONS.IOS.MICROPHONE);
                setTimeout(() => {
                    micPermissionState.setIsRequesting(false);
                }, 1000);
                
                if (micPermission === RESULTS.GRANTED) {
                    // console.log('🎤 [PERMISSION] iOS microphone granted');
                    setPermissionsGranted(true);
                    if (!isIncoming) {
                        initializeAgora();
                    }
                } else {
                    // console.log('🎤 [PERMISSION] iOS microphone denied');
                    Alert.alert(
                        'Permission Required',
                        'Microphone permission is required for voice calls.',
                        [{ text: 'OK' }]
                    );
                }
            }
        } catch (error) {
            setTimeout(() => {
                micPermissionState.setIsRequesting(false);
            }, 1000);
            console.log('🎤 [PERMISSION] Error:', error);
            Alert.alert('Error', 'Failed to request permissions');
        }
    };

    useEffect(() => {
        requestPermissions();
        return () => {
            if (engineRef.current) {
                engineRef.current.release();
            }
        };
    }, []);

    // 🔥 FIXED: Handle audio session transition from CallKit
    useEffect(() => {
        const checkAudioSessionTransition = async () => {
            try {
                const isTransitioning = await AsyncStorage.getItem('audioSessionTransitioning');
                const callKitAudioActive = await AsyncStorage.getItem('callKitAudioActive');
                
                if (isTransitioning === 'true') {
                    console.log('🎤 [AUDIO] Audio session transition detected, waiting...');
                    // Wait for transition to complete
                    await new Promise(resolve => setTimeout(resolve, 1500));
                    await AsyncStorage.removeItem('audioSessionTransitioning');
                    console.log('🎤 [AUDIO] Audio session transition completed');
                }
                
                if (callKitAudioActive === 'true') {
                    console.log('🎤 [AUDIO] CallKit audio still active, waiting for deactivation...');
                    // Wait for CallKit audio to deactivate
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    await AsyncStorage.removeItem('callKitAudioActive');
                    console.log('🎤 [AUDIO] CallKit audio deactivation completed');
                }
            } catch (error) {
                console.log('🎤 [AUDIO] Error checking audio session transition:', error);
            }
        };
        
        checkAudioSessionTransition();
    }, []);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        let voiceCheckTimer: NodeJS.Timeout;
        
        if (isCallActive && isCallAccepted) {
            timer = setInterval(() => {
                setCallDuration(prev => prev + 1);
            }, 1000);
            
            // Check voice activity every 5 seconds for debugging
            voiceCheckTimer = setInterval(() => {
                if (isInChannel && remoteUserJoined) {
                    checkRemoteVoiceActivity();
                }
            }, 5000);
        }

        return () => {
            if (timer) {
                clearInterval(timer);
            }
            if (voiceCheckTimer) {
                clearInterval(voiceCheckTimer);
            }
        };
    }, [isCallActive, isCallAccepted, isInChannel, remoteUserJoined]);

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    // Debug function to check remote user voice activity
    const checkRemoteVoiceActivity = () => {
        console.log('🔍 [VOICE ACTIVITY] Remote voice activity check:', {
            remoteUserJoined,
            remoteAudioEnabled: audioState.remoteAudioEnabled,
            remoteVolume: audioState.remoteVolume,
            lastSpeakers: lastSpeakers.map(s => ({ uid: s.uid, volume: s.volume, vad: s.vad })),
            isInChannel,
            isCallActive,
            isCallAccepted
        });
    };

    if (!permissionsGranted) {
        return null;
    }
    return (
        <ImageBackground
            source={profileImageUrl ? { uri: profileImageUrl } : images.personBg as ImageSourcePropType}
            style={styles.container}
            blurRadius={10}
        >
            <View style={styles.centerContent}>
                <Image
                    source={profileImageUrl ? { uri: profileImageUrl } : images.personBg as ImageSourcePropType}
                    style={styles.avatar}
                />
                <Text style={styles.nameText}>{receiverName}</Text>
                <Text style={styles.subText}>
                    {isCallActive && isCallAccepted ? formatTime(callDuration) : 'Calling...'}
                </Text>
                {/* Debug info for remote audio */}
            </View>
            <View style={styles.controls}>
                <>
                    <TouchableOpacity
                        style={[styles.controlButton, styles.iconButton, isMuted && styles.activeButton]}
                        onPress={toggleMute}
                    >
                        <Image
                            source={images.mic as ImageSourcePropType}
                            style={{ width: 20, height: 20 }}
                        />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={endCall}
                        style={[styles.controlButton, styles.endCallButton]}
                    >
                        <Image source={images.phone as ImageSourcePropType} style={{ width: 30, height: 10 }} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.controlButton, styles.iconButton, isSpeakerOn && styles.activeButton]}
                        onPress={toggleSpeaker}
                    >
                        <Image
                            source={images.speaker as ImageSourcePropType}
                            style={{ width: 20, height: 20 }}
                        />
                    </TouchableOpacity>
                </>
            </View>
        </ImageBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.black,
        justifyContent: 'center',
        alignItems: 'center',
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 3,
        borderColor: 'white',
        marginBottom: 24,
    },
    nameText: {
        color: colors.white,
        fontSize: 22,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 8,
    },
    subText: {
        color: colors.gray5,
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 8,
    },
    debugInfo: {
        backgroundColor: 'rgba(0,0,0,0.7)',
        padding: 10,
        borderRadius: 8,
        marginTop: 20,
    },
    debugText: {
        color: colors.white,
        fontSize: 12,
        textAlign: 'center',
        marginBottom: 2,
    },
    controls: {
        position: 'absolute',
        bottom: 80,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 40,
    },
    controlButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    endCallButton: {
        backgroundColor: colors.red,
    },
    iconButton: {
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    activeButton: {
        backgroundColor: colors.primary,
    },
    rejectButton: {
        backgroundColor: colors.red,
    },
    acceptButton: {
        backgroundColor: colors.green,
    },
    debugButton: {
        backgroundColor: colors.primary,
        padding: 8,
        borderRadius: 4,
        marginTop: 10,
    },
    debugButtonText: {
        color: colors.white,
        fontSize: 12,
        textAlign: 'center',
    },
});

export default AgoraCall;