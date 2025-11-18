import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  ImageSourcePropType,
  StatusBar,
} from 'react-native';
import { colors } from '../../constants/colors';
import { images } from '../../constants/images';
import { processProfileImageUrl } from '../../utils/cleanImageUrl';

interface FullScreenCallProps {
  receiverName: string;
  receiverImage: string;
  callDuration: number;
  isMuted: boolean;
  isSpeakerOn: boolean;
  isCallActive: boolean;
  isCallAccepted: boolean;
  onMinimize: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
}

const FullScreenCall: React.FC<FullScreenCallProps> = ({
  receiverName,
  receiverImage,
  callDuration,
  isMuted,
  isSpeakerOn,
  isCallActive,
  isCallAccepted,
  onMinimize,
  onEndCall,
  onToggleMute,
  onToggleSpeaker,
}) => {
  console.log('📱 [FullScreenCall] Rendering - receiverName:', receiverName, 'duration:', callDuration, 'isCallActive:', isCallActive);
  const profileImageUrl = processProfileImageUrl(receiverImage, 'FullScreenCall');

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <ImageBackground
      source={profileImageUrl ? { uri: profileImageUrl } : images.personBg as ImageSourcePropType}
      style={styles.container}
      blurRadius={10}
    >
      <StatusBar barStyle="light-content" />
      
      {/* 最小化ボタン */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.minimizeButton}
          onPress={onMinimize}
        >
          <Text style={styles.minimizeIcon}>−</Text>
        </TouchableOpacity>
      </View>

      {/* 中央コンテンツ */}
      <View style={styles.centerContent}>
        <Image
          source={profileImageUrl ? { uri: profileImageUrl } : images.personBg as ImageSourcePropType}
          style={styles.avatar}
        />
        <Text style={styles.nameText}>{receiverName}</Text>
        <Text style={styles.subText}>
          {isCallActive && isCallAccepted ? formatTime(callDuration) : '呼び出し中...'}
        </Text>
      </View>

      {/* コントロール */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, styles.iconButton, isMuted && styles.activeButton]}
          onPress={onToggleMute}
        >
          <Image
            source={images.mic as ImageSourcePropType}
            style={styles.controlIcon}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onEndCall}
          style={[styles.controlButton, styles.endCallButton]}
        >
          <Image 
            source={images.phone as ImageSourcePropType} 
            style={styles.phoneIcon} 
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.iconButton, isSpeakerOn && styles.activeButton]}
          onPress={onToggleSpeaker}
        >
          <Image
            source={images.speaker as ImageSourcePropType}
            style={styles.controlIcon}
          />
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  header: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  minimizeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  minimizeIcon: {
    color: colors.white,
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: -4,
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
    borderColor: colors.white,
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
  },
  iconButton: {
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  activeButton: {
    backgroundColor: colors.primary,
  },
  endCallButton: {
    backgroundColor: colors.red,
  },
  controlIcon: {
    width: 20,
    height: 20,
    tintColor: colors.white,
  },
  phoneIcon: {
    width: 30,
    height: 10,
    tintColor: colors.white,
  },
});

export default FullScreenCall;

