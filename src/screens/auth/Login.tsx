import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
  ImageBackground,
  Platform,
} from 'react-native';
import Input from '../../components/input';
import Gap from '../../constants/gap';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import PrimaryButton from '../../components/buttons/primaryButton';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { LoginApi } from '../../api/AuthApi';
import { images } from '../../constants/images';
import { colors } from '../../constants/colors';
import PhoneField from '../../components/fields/PhoneField';
import BottomButtons from '../../components/common/BottomButtons';
import AsyncStorage from '@react-native-async-storage/async-storage';

type RootStackParamList = {
  otp: { code: string; phoneNumber: string };
  termsScreen: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

const Login = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const navigation = useNavigation<NavigationProp>();

  const handlePress = async () => {
    try {
      setLoading(true);
      const res = await LoginApi({ phoneNumber });
      AsyncStorage.setItem('phoneNumber', phoneNumber)
      navigation.navigate('otp', { code: res.otp, phoneNumber });
    } catch (error: any) {
      setLoading(false);
      Alert.alert('不明な問題が発生しました', error.response?.data?.error || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (phoneNumber.length !== 11) {
      setDisabled(true);
    } else {
      setDisabled(false);
    }
  }, [phoneNumber]);

  return (
    <ImageBackground
      source={images.loginBg}
      style={styles.backgroundImage}
    >
      <StatusBar backgroundColor={'white'} barStyle={'dark-content'} />
      <View style={styles.container}>
        <Text style={styles.label}>携帯電話番号を</Text>
        <Text style={styles.label}>入力してください</Text>

        <View style={styles.contentWrapper}>
          <Text style={styles.subText}>
            入力後に認証コードが送信されます。
          </Text>
          <View style={styles.inputWrapper}>
            <PhoneField
              placeholder="ハイフンの入力は不要です"
              bgColor='rgba(255, 255, 255, 0.2)'
              textColor='rgba(255, 255, 255, 0.4)'
              onChange={setPhoneNumber}
              width={"100%"}
            />
          </View>
          {/* Or */}
          <View style={styles.orContainer}>
            <View style={styles.line} />
            <Text style={styles.orText}>または</Text>
            <View style={styles.line} />
          </View>

          <View style={[styles.inputWrapper, { marginBottom: 0, marginTop: 24 }]}>
            <PrimaryButton
              text="利用申請を提出"
              onPress={() => navigation.navigate('termsScreen')}
              icon={false}
              iconSource={null}
              iconSourceRight={null}
              backgroundColor={'rgba(4, 17, 57, 1)'}
              borderColor={'rgba(255, 255, 255, 0.7)'}
              textColor={'rgba(255, 255, 255, 0.7)'}
            />
          </View>
        </View>
      </View>
      <BottomButtons
        primaryPress={handlePress}
        backPress={() => navigation.goBack()}
        isScrolledToBottom={false}
        style={{ paddingBottom: Platform.OS === 'ios' ? 40 : 15, backgroundColor: 'rgba(0, 11, 43, 1)' }}
        text="次へ"
        isDarkMode={true}
      />
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    resizeMode: 'cover',
    backgroundColor: "rgba(0, 11, 43, 1)",
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  label: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
    color: colors.white,
    textAlign: 'center',
  },
  contentWrapper: {
    flexDirection: 'column',
    padding: 24,
    backgroundColor: 'rgba(4, 17, 57, 1)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subText: {
    fontSize: 14,
    color: colors.white,
    textAlign: 'center',
    marginBottom: 16,
  },
  inputWrapper: {
    width: '100%',
    marginBottom: 16,
  },
  orContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  orText: {
    marginHorizontal: 8,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.4)',
    textAlign: 'center',
  },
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
});

export default Login;
