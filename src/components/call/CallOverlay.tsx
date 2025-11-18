import React from 'react';
import { Modal, View, StyleSheet } from 'react-native';
import { useCallContext } from '../../context/CallContext';
import PipWindow from './PipWindow';
import FullScreenCall from './FullScreenCall';

const CallOverlay: React.FC = () => {
  const {
    isInCall,
    isPipMode,
    callData,
    callDuration,
    isMuted,
    isSpeakerOn,
    isCallActive,
    isCallAccepted,
    togglePipMode,
    endCall,
    toggleMute,
    toggleSpeaker,
  } = useCallContext();

  console.log('🎨 [CallOverlay] Render check:', {
    isInCall,
    hasCallData: !!callData,
    isPipMode,
    callDataReceiverId: callData?.receiverId,
  });

  if (!isInCall || !callData) {
    console.log('🎨 [CallOverlay] Not rendering - isInCall:', isInCall, 'hasCallData:', !!callData);
    return null;
  }

  console.log('🎨 [CallOverlay] Rendering overlay - isPipMode:', isPipMode);

  // PiPモード時は絶対位置のViewとして表示（背景が透過される）
  if (isPipMode) {
    return (
      <View style={styles.pipContainer} pointerEvents="box-none">
        <PipWindow
          receiverName={callData.receiverName}
          receiverImage={callData.receiverImage}
          callDuration={callDuration}
          isMuted={isMuted}
          onExpand={togglePipMode}
          onEndCall={endCall}
          onToggleMute={toggleMute}
        />
      </View>
    );
  }

  // フルスクリーンモード時はModalを使用
  return (
    <Modal
      transparent={false}
      visible={isInCall}
      animationType="fade"
      onRequestClose={endCall}
      statusBarTranslucent
    >
      <FullScreenCall
        receiverName={callData.receiverName}
        receiverImage={callData.receiverImage}
        callDuration={callDuration}
        isMuted={isMuted}
        isSpeakerOn={isSpeakerOn}
        isCallActive={isCallActive}
        isCallAccepted={isCallAccepted}
        onMinimize={togglePipMode}
        onEndCall={endCall}
        onToggleMute={toggleMute}
        onToggleSpeaker={toggleSpeaker}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  pipContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
});

export default CallOverlay;

