import React, { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
} from 'react-native';
import PrimaryButton from '../../components/buttons/primaryButton';
import Gap from '../../constants/gap';
import {
  heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import BackButton from '../../components/buttons/BackButton';
import TermsContent from '../../components/sections/terms/TermsContent';
import BottomButtons from '../../components/common/BottomButtons';

const TermsScreen = () => {
  const navigation = useNavigation();
  const [isScrolledToBottom, setIsScrolledToBottom] = useState(false);





  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>SCOUTY利用規約</Text>

      <TermsContent isScrolledToBottom={isScrolledToBottom} setIsScrolledToBottom={setIsScrolledToBottom} />

      {/* Buttons */}
      <BottomButtons
        backPress={() => navigation.goBack()}
        primaryPress={() => navigation.navigate('signup')}
        isScrolledToBottom={isScrolledToBottom}
      />
    </SafeAreaView>
  );
};

export default TermsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 22,
    color: colors.grayAlpha100,
  },
});
