import {
  StyleSheet,
  View,
  Image,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
  DimensionValue,
} from 'react-native';
import React from 'react';
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import { colors } from '../../constants/colors';
import { images } from '../../constants/images';

interface PrimaryButtonProps {
  text?: string;
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  check?: boolean;
  icon?: boolean;
  iconSource: any;
  iconSourceRight: any;
  iconRight?: boolean;
  width?: DimensionValue;
  loaderColor?: string;
}

const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  text = '',
  textColor = 'white',
  backgroundColor = colors.primary,
  borderColor = colors.primary,
  borderRadius = 12,
  onPress,
  loading = false,
  disabled = false,
  check = false,
  icon = false,
  iconSource = null,
  iconSourceRight = null,
  iconRight = false,
  width = '100%',
  loaderColor = 'white',
}) => {
  const commonStyles: ViewStyle = {
    flexDirection: 'row',
    borderRadius: borderRadius,
    width: width,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  };

  const checkTrueStyles = {
    backgroundColor: backgroundColor,
    borderColor: borderColor,
  };

  const checkFalseStyles = {
    backgroundColor: disabled ? colors.blue30 : backgroundColor,
    borderColor: disabled ? colors.blue30 : borderColor,
  };

  return (
    <View style={{}}>
      <TouchableOpacity
        onPress={!disabled ? onPress : undefined}
        style={[commonStyles, check ? checkTrueStyles : checkFalseStyles]}>
        {icon && (
          <>
            {iconSource}
            {text && <View style={{ width: wp(4) }} />}
          </>
        )}
        {!loading ? (
          <Text
            style={{
              color: textColor,
              fontSize: 14,
              fontWeight: '700',
            }}>
            {text}
          </Text>
        ) : (
          <ActivityIndicator style={{}} color={loaderColor} size={'small'} />
        )}
        {iconRight && (
          <>
            <View style={{ width: wp(2) }} />
            {iconSourceRight}
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

export default PrimaryButton;

const styles = StyleSheet.create({});
