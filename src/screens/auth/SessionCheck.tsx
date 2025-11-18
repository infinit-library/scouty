import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, Platform, NativeModules } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { hasValidSession, getToken, removeToken } from '../../redux/slices/userSlice';
import { GetUserApi } from '../../api/ProfileApi';
import { useDispatch } from 'react-redux';
import { setUser } from '../../redux/slices/userSlice';
import { colors } from '../../constants/colors';
const { CallEventBridge } = NativeModules;
type RootStackParamList = {
  main: undefined;
  getStarted: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

const SessionCheck = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useDispatch();

  const checkSession = async () => {
    try {
      console.log('🔍 [SessionCheck] セッション確認開始...');
      setError(null);
      
      const hasSession = await hasValidSession();
      console.log('🔍 [SessionCheck] セッション有効性:', hasSession);

      if (hasSession) {
        const token = await getToken();
        console.log('🔍 [SessionCheck] トークン取得:', token ? '存在' : 'null');

        if (token) {
          try {
            console.log('🔍 [SessionCheck] ユーザーデータ取得開始...');
            const user = await GetUserApi();
            console.log('🔍 [SessionCheck] ユーザーデータ取得結果:', user ? '成功' : 'null');

            if (user?.data) {
              console.log('🔍 [SessionCheck] ユーザーデータをReduxに保存');
              dispatch(setUser(user.data));
              
              // 通話関連のチェックを先に行う
              if (Platform.OS === 'ios') {
                try {
                  const pendingCallData = await CallEventBridge.getPendingCallDataFromFile();
                  if(pendingCallData) {
                    console.log('📞 [SessionCheck] 保留中の通話データ検出 - 直接通話画面に遷移');
                    await navigation.navigate('AgoraCall' as any, {
                      receiverImage: pendingCallData.callerImage,
                      receiverName: pendingCallData.callerName,
                      receiverId: pendingCallData.callerId,
                      device_id: pendingCallData.device_id,
                      isIncoming: true,
                      channelName: pendingCallData.channelName,
                      acceptCalling: true
                    });
                    return;
                  }
                } catch (callError) {
                  console.error('❌ [SessionCheck] 通話データ取得エラー:', callError);
                }
              }
              console.log('🔍 [SessionCheck] 有効なセッション確認 - GetStarted画面に遷移');
              navigation.reset({
                index: 0,
                routes: [{ name: 'getStarted' }],
              });
              return;
            } else {
              console.log('⚠️ [SessionCheck] レスポンスにユーザーデータがありません');
              setError('ユーザーデータの取得に失敗しました');
            }
          } catch (apiError) {
            console.error('❌ [SessionCheck] ユーザーデータ取得エラー:', apiError);
            setError('ネットワークエラーが発生しました');
            // API呼び出しに失敗した場合、トークンをクリアしてログイン画面に誘導
            await removeToken();
          }
        } else {
          console.log('⚠️ [SessionCheck] トークンがnullです');
        }
      } else {
        console.log('🔍 [SessionCheck] セッションが無効です');
      }

      // 有効なセッションがない、またはAPI呼び出しに失敗した場合
      console.log('🔍 [SessionCheck] GetStarted画面に遷移（セッションなし）');
      navigation.reset({
        index: 0,
        routes: [{ name: 'getStarted' }],
      });
    } catch (error) {
      console.error('❌ [SessionCheck] セッション確認エラー:', error);
      setError('アプリの初期化中にエラーが発生しました');
      
      // エラーが発生した場合でもGetStarted画面に遷移
      console.log('🔍 [SessionCheck] エラー発生のためGetStarted画面に遷移');
      navigation.reset({
        index: 0,
        routes: [{ name: 'getStarted' }],
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
        {error && (
          <Text style={styles.errorText}>{error}</Text>
        )}
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 11, 43, 1)',
  },
  errorText: {
    color: 'white',
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 20,
  },
});

export default SessionCheck; 