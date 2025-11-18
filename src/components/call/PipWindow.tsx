import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  Dimensions,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { images } from '../../constants/images';
import { processProfileImageUrl } from '../../utils/cleanImageUrl';

interface PipWindowProps {
  receiverName: string;
  receiverImage: string;
  callDuration: number;
  isMuted: boolean;
  onExpand: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PIP_WIDTH = 120;
const PIP_HEIGHT = 160;
const EDGE_MARGIN = 20;

const PipWindow: React.FC<PipWindowProps> = ({
  receiverName,
  receiverImage,
  callDuration,
  isMuted,
  onExpand,
  onEndCall,
  onToggleMute,
}) => {
  console.log('🪟 [PipWindow] Rendering - receiverName:', receiverName, 'duration:', callDuration);
  const insets = useSafeAreaInsets();
  const profileImageUrl = processProfileImageUrl(receiverImage, 'PipWindow');

  // 初期位置は右上
  const initialX = SCREEN_WIDTH - PIP_WIDTH - EDGE_MARGIN;
  const initialY = insets.top + EDGE_MARGIN;

  const pan = useRef(new Animated.ValueXY({ x: initialX, y: initialY })).current;
  const isDragging = useRef(false);
  const lastTap = useRef(0);

  // 画面端に吸着させる関数
  const snapToEdge = (gestureState: any) => {
    const currentX = gestureState.moveX - PIP_WIDTH / 2;
    const currentY = gestureState.moveY - PIP_HEIGHT / 2;

    // 左右どちらに近いか判定
    const shouldSnapLeft = currentX < SCREEN_WIDTH / 2;
    
    const snapX = shouldSnapLeft 
      ? EDGE_MARGIN 
      : SCREEN_WIDTH - PIP_WIDTH - EDGE_MARGIN;

    // Y座標は現在位置を維持（ただし画面内に収める）
    const minY = insets.top + EDGE_MARGIN;
    const maxY = SCREEN_HEIGHT - PIP_HEIGHT - insets.bottom - EDGE_MARGIN;
    const snapY = Math.max(minY, Math.min(maxY, currentY));

    Animated.spring(pan, {
      toValue: { x: snapX, y: snapY },
      useNativeDriver: false,
      tension: 100,
      friction: 10,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // 少し動いたらドラッグと判定
        return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: () => {
        isDragging.current = true;
        pan.setOffset({
          // @ts-ignore
          x: pan.x._value,
          // @ts-ignore
          y: pan.y._value,
        });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_, gestureState) => {
        pan.flattenOffset();
        
        if (isDragging.current) {
          snapToEdge(gestureState);
          isDragging.current = false;
        } else {
          // ドラッグしていない = タップ
          handleTap();
        }
      },
    })
  ).current;

  const handleTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTap.current < DOUBLE_TAP_DELAY) {
      // ダブルタップ
      onExpand();
    } else {
      // シングルタップ - 何もしない、または他の動作
    }
    
    lastTap.current = now;
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.container,
        {
          transform: pan.getTranslateTransform(),
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onExpand}
        style={styles.content}
      >
        {/* アバター */}
        <Image
          source={profileImageUrl ? { uri: profileImageUrl } : images.personBg as ImageSourcePropType}
          style={styles.avatar}
        />

        {/* 名前 */}
        <Text style={styles.nameText} numberOfLines={1}>
          {receiverName}
        </Text>

        {/* 通話時間 */}
        <Text style={styles.durationText}>
          {formatTime(callDuration)}
        </Text>

        {/* コントロールボタン */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.controlButton, isMuted && styles.mutedButton]}
            onPress={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
          >
            <Image
              source={images.mic as ImageSourcePropType}
              style={styles.controlIcon}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.endCallButton]}
            onPress={(e) => {
              e.stopPropagation();
              onEndCall();
            }}
          >
            <Image
              source={images.phone as ImageSourcePropType}
              style={styles.phoneIcon}
            />
          </TouchableOpacity>
        </View>

        {/* ドラッグインジケーター */}
        <View style={styles.dragIndicator} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: PIP_WIDTH,
    height: PIP_HEIGHT,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.black,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: colors.white,
    marginBottom: 6,
  },
  nameText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 2,
  },
  durationText: {
    color: colors.gray5,
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 8,
  },
  controls: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  controlButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mutedButton: {
    backgroundColor: colors.primary,
  },
  endCallButton: {
    backgroundColor: colors.red,
  },
  controlIcon: {
    width: 14,
    height: 14,
    tintColor: colors.white,
  },
  phoneIcon: {
    width: 18,
    height: 6,
    tintColor: colors.white,
  },
  dragIndicator: {
    position: 'absolute',
    top: 4,
    width: 30,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
});

export default PipWindow;

