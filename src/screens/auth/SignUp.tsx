import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import Input from '../../components/input';
import Gap from '../../constants/gap';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import DatePicker from 'react-native-date-picker';
import PrimaryButton from '../../components/buttons/primaryButton';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { images } from '../../constants/images';
import { colors } from '../../constants/colors';
// import AWS from 'aws-sdk';
import RNFS from 'react-native-fs';
import { toByteArray } from 'base64-js';
import { signUp } from '../../api/services/Auth.Service';
import { Icons } from '../../constants/Icons';
import StoreCard from '../../components/sections/signup/StoreCard';
import TextField from '../../components/fields/TextField';
import DateField from '../../components/fields/DateField';
import IDUpload from '../../components/sections/signup/IDUpload';
import PhoneField from '../../components/fields/PhoneField';
import BottomButtons from '../../components/common/BottomButtons';
import { RegisterApi, uploadImageToS3 } from '../../api/AuthApi';
import { OneSignal } from 'react-native-onesignal';




const SignUp = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [address, setAddress] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [phoneNumber, setPhoneNumber] = useState('');
  const [idImage, setIdImage] = useState('');
  const [disabled, setDisabled] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

  useEffect(() => {
    // displayName が設定されているか、firstName/lastName の少なくとも一方が設定されている必要がある
    const hasValidName = displayName || firstName || lastName;
    const isFormValid = hasValidName && address && phoneNumber && idImage.uri;

    // Check if the phone number is valid (11 digits)
    const phoneNumberRegex = /^\d{11}$/;
    const isPhoneNumberValid = phoneNumberRegex.test(phoneNumber);

    // Check if the date is not in the future or if the user is under 18
    const today = new Date();
    const eighteenYearsAgo = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
    const isDateValid = date <= eighteenYearsAgo && date <= today;

    setDisabled(!isFormValid || !isPhoneNumberValid || !isDateValid);
  }, [firstName, lastName, displayName, address, phoneNumber, idImage, date]);

  const handleSignUp = async () => {
    setLoading(true);
    try {
      const playerId = await OneSignal.User.pushSubscription.getIdAsync()
      console.log(playerId);

      const image = await uploadImageToS3(idImage?.fileName.split('.')[0], idImage?.fileName.split('.').pop(), idImage?.base64);
      const res = await RegisterApi({ firstName, lastName, displayName, phoneNumber, address, dob: date.toISOString(), governmentID: image, device_id:playerId });

      setLoading(false);
      navigation.navigate('success');


    } catch (error) {
      setLoading(false);
      console.error('Error during sign up:', error.response.data.error);
      if (error.response.data.error === 'Phone number already registered') {
        Alert.alert('Error', 'この電話番号は既に登録されています。');
      } else {
        Alert.alert('Error', 'サインアップ中にエラーが発生しました。もう一度お試しください。');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>SCOUTY利用申請</Text>
      <ScrollView
        style={styles.ScrollView}>

        <StoreCard />

        {/* 40px gap */}
        <Gap height={40} />

        <View style={styles.rowFields}>
          <TextField
            placeholder="姓"
            onChange={setLastName}
            width={wp(43)}
          />

          <TextField
            placeholder="名"
            onChange={setFirstName}
            width={wp(43)}
          />
        </View>

        <Gap height={32} />

        <TextField
          placeholder="表示名（20文字以内）"
          onChange={setDisplayName}
          width={wp(90)}
          value={displayName}
        />

        <Gap height={32} />

        <TextField
          placeholder="住所"
          onChange={setAddress}
          width={wp(90)}
        />

        <Gap height={32} />

        <PhoneField
          placeholder="電話番号"
          onChange={setPhoneNumber}
          bgColor={colors.blue5}
          textColor={colors.grayAlpha100}
          placeholderTextColor={colors.blue40}
          width={wp(90)}
        />

        <Gap height={32} />

        <DateField date={date} setDate={setDate} />

        <Gap height={32} />

        <IDUpload modalVisible={modalVisible} setModalVisible={setModalVisible} imageUri={idImage} setImageUri={setIdImage} />

      </ScrollView>
      {/* Overlay for the Modal */}
      {modalVisible && <View style={styles.overlay} />}

      {/* Buttons */}
      <BottomButtons
        backPress={() => navigation.goBack()}
        primaryPress={handleSignUp}
        isScrolledToBottom={!disabled}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    paddingTop: 48,
    backgroundColor: colors.background,
  },
  ScrollView: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
    paddingHorizontal: 24,
  },
  rowFields: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1,
  },
});

export default SignUp;
