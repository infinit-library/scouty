import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { FULL_WIDTH } from '../../constants/gap';
import { useNavigation } from '@react-navigation/native';
import { OneSignal, LogLevel } from 'react-native-onesignal';
import { removeOrientationListener } from 'react-native-responsive-screen';
import { removeToken } from '../../redux/slices/userSlice';


const menuData = [
  { id: 0, label: '条件検索', icon: <Icons.ConditionSearch />, navigation: 'ConditionSearch' },
  { id: 1, label: 'マップ検索', icon: <Icons.MapSearch />, navigation: 'MapSearch' },
  { id: 2, label: 'キーワード検索', icon: <Icons.KeywordSearch />, navigation: 'KeywordSearch' },
  { id: 3, label: 'お気に入り店舗', icon: <Icons.FavoriteStore />, navigation: 'FavoriteStore' },
];

const StoreInfo = () => {
  const navigation = useNavigation();


  const handleRegisterMobile = async () => {
    removeToken()
  };

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <View style={styles.iconWrapper}>
          {/* Replace with actual Image or SVG */}
          <Icons.StoreIcon />
        </View>
      </View>

      
    

      {menuData.map((item, index) => (

        <TouchableOpacity key={index} style={styles.menuItem} activeOpacity={0.8} onPress={() => navigation.navigate(item.navigation)}>

          <View style={[styles.shadow, styles.shadow1]} />
          <View style={[styles.shadow, styles.shadow2]} />
          {/* Replace with <Image source={...}/> or SVG */}
          {item.icon}
          <Text style={styles.menuText}>{item.label}</Text>
          <Icons.Chevron />
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    paddingHorizontal: 24,
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
  },
  text: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  topSection: {
    width: '100%',
    height: FULL_WIDTH * 0.9,
    alignItems: 'center',
    position: 'relative',
  },
  iconWrapper: {
    width: FULL_WIDTH * 1.6,
    height: FULL_WIDTH * 1.6,
    position: 'absolute',
    top: FULL_WIDTH * -0.8,
    backgroundColor: colors.homeBg,
    borderRadius: 1000000,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 48,
  },
  menuContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  menuItem: {
    backgroundColor: colors.white,
    borderRadius: 16,
    marginBottom: 16,
    flexDirection: 'row',
    height: 64,
    paddingHorizontal: 24,
    alignItems: 'center',
    elevation: 3,
  },
  menuText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 16,
    color: colors.grayAlpha100,
  },
  shadow: {
    ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
    borderRadius: 24,
  },
  shadow1: {
    shadowColor: 'rgba(0, 0, 0, 0.08)',
    backgroundColor: colors.white,
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 40,
    elevation: 3, // For Android shadow
  },
  shadow2: {
    shadowColor: 'rgba(0, 116, 255, 0.05)',
    backgroundColor: colors.white,
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 40,
    elevation: 3, // For Android shadow
  },
});

export default StoreInfo;
