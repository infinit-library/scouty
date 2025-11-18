import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  TouchableWithoutFeedback,
  Alert,
  KeyboardAvoidingView,
  Platform,
  NativeModules,
} from 'react-native';
import Gap from '../../constants/gap';
import {
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import PrimaryButton from '../../components/buttons/primaryButton';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { images } from '../../constants/images';
import { colors } from '../../constants/colors';
import { StackNavigationProp } from '@react-navigation/stack';
import { VerifyOtpApi, updateDeviceIdApi } from '../../api/AuthApi';
import { setUser, storeToken } from '../../redux/slices/userSlice';
import { useDispatch } from 'react-redux';
import { OtpInput } from "react-native-otp-entry";
import BottomButtons from '../../components/common/BottomButtons';
import { GetUserApi } from '../../api/ProfileApi';
import { OneSignal } from 'react-native-onesignal';
import { connectNativeSocketWithToken } from '../../utils/localStorage';
import { HOSTNAME } from '../../../config';
const { NativeStorageBridge } = NativeModules;

type RootStackParamList = {
  main: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

interface RouteParams {
  code: string;
  phoneNumber: string;
}

const OTP = () => {
  const [otp, setOtp] = useState('');
  const [disabled, setDisabled] = useState(false);
  const dispatch = useDispatch();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { code, phoneNumber } = route.params as RouteParams;

  useEffect(() => {
    if (otp.length < 6) {
      setDisabled(true);
    } else {
      setDisabled(false);
    }
  }, [otp]);

  const handleVerifyOtp = async () => {
    try {
      const res = await VerifyOtpApi({ phoneNumber, otp: otp });

      // Store token with 14-day expiration
      NativeStorageBridge.saveToUserDefaults('token', res.token);
      await storeToken(res.token);

      // デバイストークンを登録（トークン発行後）
      try {
        const playerId = await OneSignal.User.pushSubscription.getIdAsync();
        if (playerId) {
          await updateDeviceIdApi({ phoneNumber: phoneNumber, device_id: playerId });

          await connectNativeSocketWithToken();
          const { getVoipToken } = require('../../utils/CallKeepService');
          const actualVoipToken = await getVoipToken();
          console.log('🔍 [OTP] VoIP Token取得開始', actualVoipToken);
          const response = await fetch(`${HOSTNAME}auth/update-voip-token`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${res.token}`,
            },
            body: JSON.stringify({
              voip_token: actualVoipToken,
            }),
          });
        }
      } catch (deviceError) {
        console.log('デバイストークン登録エラー:', deviceError);
        // デバイストークン登録に失敗してもログインは続行
      }

      const user = await GetUserApi();
      dispatch(setUser(user?.data));
      
      navigation.reset({
        index: 0,
        routes: [{ name: 'main' }],
      });
    } catch (error: any) {
      Alert.alert('Invalid OTP', error.response?.data?.error || 'An error occurred');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={'white'} barStyle={'dark-content'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 30 : 0}
        style={styles.keyboardContainer}
      >

        <View style={{ paddingHorizontal: 24, flex: 1 }}>
          <Gap height={48} />
          <Text style={styles.label}>認証コードを{'\n'}入力してください</Text>
          <Gap height={32} />
          <Text style={styles.subText}>
            {phoneNumber}に届いた {'\n'}6桁の認証コードを入力してください
          </Text>
          <Gap height={32} />
          {/* <OTPInput otp={otp} setOtp={setOtp} /> */}
          <OtpInput
            numberOfDigits={6}
            focusColor={colors.primary}
            focusStickBlinkingDuration={500}
            autoFocus={true}
            onFilled={(val) => {
              setOtp(val);
            }}
            theme={{
              pinCodeContainerStyle: styles.otpContainerStyle,
              pinCodeTextStyle: styles.pinCodeText,
            }}
          />

          <Gap height={hp(2)} />
          <View
            style={{
              alignSelf: 'center',
              flexDirection: 'row',
            }}>
            <Text style={[styles.subText, { color: colors.grayAlpha100, fontWeight: '700' }]}>SMSが届いていませんか? </Text>
            <TouchableWithoutFeedback onPress={() => null}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>再送する​​</Text>
            </TouchableWithoutFeedback>
          </View>
        </View>


        <View style={{ marginBottom: -20 }}>
          <BottomButtons
            primaryPress={handleVerifyOtp}
            backPress={() => navigation.goBack()}
            isScrolledToBottom={!disabled}
            text="次へ"
          />
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  otpContainerStyle: {
    width: '15%',
    marginVertical: 10,
    borderWidth: 0,
    backgroundColor: colors.blue5,
  },
  pinCodeText: { color: colors.primary, fontSize: 20, fontWeight: "700" },
  button: {
    backgroundColor: 'black',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footerText: {
    marginTop: 20,
    textAlign: 'center',
    color: '#007AFF',
  },
  label: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
  },
  subText: {
    fontSize: 14,
    color: colors.grayAlpha60,
  },
});

export default OTP;
