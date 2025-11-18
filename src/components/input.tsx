import React, { useState } from 'react';
import { Text, View, Image, TextInput } from 'react-native';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import { colors } from '../constants/colors';
import { images } from '../constants/images';

interface InputProps {
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  width?: number;
  isPassword?: boolean;
  setError?: any;
  value?: string;
  updateVal?: any;
  placeHolder?: string;
  disable?: boolean;
  mode?: React.ReactNode;
  source?: React.ReactNode;
  inputLimit?: boolean;
  maxLength?: number;
  error?: string;
  errorMessage?: string;
  half?: boolean;
  textInputWidth?: number;
  placeholderTextColor?: string;
}

const Input: React.FC<InputProps> = ({
  value,
  updateVal,
  placeHolder,
  disable,
  mode = 'text',
  isPassword = false,
  source = '',
  inputLimit = false,
  maxLength,
  error,
  setError,
  errorMessage,
  half,
  textInputWidth = wp(90),
  backgroundColor = colors.white,
  placeholderTextColor = colors.optionText,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const toggleShowPassword = () => {
    setShowPassword(prevState => !prevState);
  };

  const [limit, setLimit] = useState(0);

  return (
    <>
      <View
        style={{
          backgroundColor: backgroundColor,
          width: half ? wp(43) : textInputWidth,
          flexDirection: 'row',
          borderWidth: 1,
          borderColor: colors.black,
        }}>
        {source && (
          <View
            style={{
              width: '14%',
              //   backgroundColor: 'pink',
              justifyContent: 'center',
            }}>
            <Image
              source={source}
              resizeMode="contain"
              style={{
                alignSelf: 'center',
                width: hp(2),
                height: hp(2),
                opacity: value ? 1 : 0.4,
              }}
            />
          </View>
        )}
        <TextInput
          inputMode={mode}
          editable={disable ? false : true}
          onChangeText={val => {
            updateVal(val);
            if (inputLimit) {
              setLimit(val.length);
            }
          }}
          value={String(value)}
          // multiline={false}
          onChange={() => {
            error == true ? setError(false) : null;
          }}
          onFocus={() => {
            error == true ? setError(false) : null;
          }}
          maxLength={inputLimit ? maxLength : undefined}
          secureTextEntry={isPassword && !showPassword}
          placeholder={placeHolder}
          placeholderTextColor={placeholderTextColor}
          style={{
            fontSize: 16,
            // textAlign: 'left',
            color: colors.title,
            opacity: 1,
            paddingHorizontal: source ? wp(0.2) : wp(5),
            alignSelf: 'center',
            height: hp(6),
            // width:source ? '70%' : '85%',
            flex: 1,
            // backgroundColor:'pink'
          }}
        />
        <View
          style={{
            width: '15%',
            justifyContent: 'center',
          }}>
        </View>
      </View>
      {error && (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-start',
            marginVertical: hp(1),
            alignItems: 'center',
            width: textInputWidth,
          }}>
          <Image
            source={images.alert}
            style={{
              width: wp(4),
              marginLeft: wp(3),
              height: wp(4),
              marginRight: wp(3),
              resizeMode: 'contain',
            }}
          />
          <Text style={[{ color: 'red', fontSize: 10 }]}>{errorMessage}</Text>
        </View>
      )}
    </>
  );
};

export default Input;
