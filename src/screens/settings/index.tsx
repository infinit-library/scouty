import React from 'react';
import { StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { colors } from '../../constants/colors';
import ProfileCard from '../../components/sections/settings/ProfileCard';
import ProfileData from '../../components/sections/settings/ProfileData';
import PushNotifications from '../../components/sections/settings/PushNotifications';
import { useSelector } from 'react-redux';

const Settings = () => {
  const userData = useSelector((state: any) => state.user.user);
  console.log("userData", userData);
  
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={{ flex: 1 }}>
        <ProfileCard />

        {userData && (
          <ProfileData
            displayName={userData.displayName || `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || 'ユーザー'}
            phoneNumber={userData.phoneNumber}
            birthDate={userData.dob}
          />
        )}

        <PushNotifications
          userData={userData}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

export default Settings;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
