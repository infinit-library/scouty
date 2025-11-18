import React, { useEffect } from 'react';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useCallContext } from '../../context/CallContext';
import { Alert } from 'react-native';

interface AgoraCallRouteParams {
  receiverImage: string;
  receiverName: string;
  receiverId: string;
  device_id: string;
  isIncoming?: boolean;
  channelName?: string;
  acceptCalling?: string;
}

/**
 * AgoraCallWrapper
 * 
 * 既存のAgoraCall画面への遷移を捕捉し、CallContextを使用して通話を開始する。
 * 実際の通話UIはCallOverlayで表示されるため、この画面は通話開始処理のみを行う。
 */
const AgoraCallWrapper: React.FC = () => {
  const route = useRoute<RouteProp<Record<string, AgoraCallRouteParams>, string>>();
  const navigation = useNavigation();
  const user = useSelector((state: any) => state.user.user);
  const { startCall, isInCall } = useCallContext();

  const {
    receiverImage,
    receiverName,
    receiverId,
    device_id,
    isIncoming = false,
    channelName: existingChannelName,
  } = route.params || {};

  useEffect(() => {
    const initializeCall = async () => {
      try {
        // 既に通話中の場合は何もしない
        if (isInCall) {
          navigation.goBack();
          return;
        }

        // userが存在しない場合はエラー
        if (!user || !user._id) {
          console.log('❌ [AgoraCallWrapper] User not found');
          Alert.alert('エラー', 'ユーザー情報の取得に失敗しました');
          navigation.goBack();
          return;
        }

        const channelName = existingChannelName || `call-${user._id}`;
        const userId = user._id;

        const callData = {
          receiverId,
          receiverName,
          receiverImage,
          channelName,
          device_id,
          isIncoming,
        };

        console.log('📞 [AgoraCallWrapper] Starting call with data:', callData);
        
        await startCall(callData, userId);

        // 通話が開始されたらこの画面から戻る
        // （CallOverlayが表示されるため）
        navigation.goBack();
      } catch (error) {
        console.log('❌ [AgoraCallWrapper] Error starting call:', error);
        Alert.alert('エラー', '通話の開始に失敗しました');
        navigation.goBack();
      }
    };

    initializeCall();
  }, []);

  // この画面は何も表示しない（CallOverlayが通話UIを表示）
  return null;
};

export default AgoraCallWrapper;

