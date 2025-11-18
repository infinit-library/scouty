import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  PermissionsAndroid,
  Alert,
} from 'react-native';
import {
  IRtcEngine,
  ChannelProfileType,
  ClientRoleType,
  RtcSurfaceView,
  VideoRenderModeType,
} from 'react-native-agora';
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';

interface VideoCallProps {
  channelName: string;
  token: string;
  uid: number;
  onCallEnd: () => void;
}

const VideoCall: React.FC<VideoCallProps> = ({
  channelName,
  token,
  uid,
  onCallEnd,
}) => {
  const [engine, setEngine] = useState<IRtcEngine | null>(null);
  const [peerIds, setPeerIds] = useState<number[]>([]);

  useEffect(() => {
    initializeAgora();
    return () => {
      engine?.leaveChannel();
      engine?.destroy();
    };
  }, []);

  const initializeAgora = async () => {
    try {
      // Request permissions
      if (Platform.OS === 'android') {
        await requestCameraAndAudioPermission();
      }

      // Initialize RTC Engine
      const rtcEngine = await IRtcEngine.create('YOUR_APP_ID'); // Replace with your Agora App ID
      await rtcEngine.enableVideo();
      await rtcEngine.setChannelProfile(ChannelProfileType.ChannelProfileLiveBroadcasting);
      await rtcEngine.setClientRole(ClientRoleType.ClientRoleBroadcaster);

      // Set up event handlers
      rtcEngine.addListener('UserJoined', (uid: number, elapsed: number) => {
        setPeerIds(prev => [...prev, uid]);
      });

      rtcEngine.addListener('UserOffline', (uid: number, reason: number) => {
        setPeerIds(prev => prev.filter(id => id !== uid));
      });

      rtcEngine.addListener('Error', (err: any) => {
        console.log('Error:', err);
        Alert.alert('Error', 'An error occurred during the call');
      });

      // Join channel
      await rtcEngine.joinChannel(token, channelName, null, uid);

      setEngine(rtcEngine);
    } catch (e) {
      console.error('Error initializing Agora:', e);
      Alert.alert('Error', 'Failed to initialize video call');
    }
  };

  const requestCameraAndAudioPermission = async () => {
    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      ]);

      if (
        granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED &&
        granted['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.GRANTED
      ) {
        console.log('Permissions granted');
      } else {
        console.log('Permissions denied');
        Alert.alert('Permissions Required', 'Camera and microphone permissions are required for video calls');
      }
    } catch (err) {
      console.warn(err);
    }
  };

  const renderVideos = () => {
    return (
      <View style={styles.videoContainer}>
        <RtcSurfaceView
          style={styles.localVideo}
          channelId={channelName}
          renderMode={VideoRenderModeType.Hidden}
          zOrderMediaOverlay={true}
        />
        {peerIds.map((peerId) => (
          <RtcSurfaceView
            key={peerId}
            style={styles.remoteVideo}
            uid={peerId}
            channelId={channelName}
            renderMode={VideoRenderModeType.Hidden}
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderVideos()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  localVideo: {
    width: wp('100%'),
    height: hp('100%'),
    position: 'absolute',
    top: 0,
    left: 0,
  },
  remoteVideo: {
    width: wp('30%'),
    height: hp('20%'),
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: '#2c3e50',
    borderRadius: 10,
  },
});

export default VideoCall; 