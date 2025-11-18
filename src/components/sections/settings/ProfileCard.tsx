import {View, StyleSheet, Alert} from 'react-native';
import React, {useEffect} from 'react';
import ProfilePicture from './ProfilePicture';
import TextField from '../../fields/TextField';
import {widthPercentageToDP as wp} from 'react-native-responsive-screen';
import PrimaryButton from '../../buttons/primaryButton';
import {colors} from '../../../constants/colors';
import {GetUserApi, UpdateProfileApi} from '../../../api/ProfileApi';
import {useDispatch, useSelector} from 'react-redux';
import {setUser} from '../../../redux/slices/userSlice';
import {HOSTNAME} from '../../../../config';
import { processProfileImageUrl } from '../../../utils/cleanImageUrl';

const ProfileCard = () => {
  const [imageUri, setImageUri] = React.useState<string | null>(null);
  const [selectedImage, setSelectedImage] = React.useState<any>(null);
  const [modalVisible, setModalVisible] = React.useState(false);
  const [displayName, setDisplayName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const dispatch = useDispatch();
  const user = useSelector((state: any) => state.user);
  console.log('user.user.profilePicture', processProfileImageUrl(user.user.profilePicture));
  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const response = await GetUserApi();
      console.log('Full API Response:', response);
      if (response?.data) {
          setDisplayName(response.data.displayName || '');
          // Use the profile picture URL directly from the API
        const profilePic = response.data.profilePicture;
        console.log('Profile Picture from API:', profilePic);
        setImageUri(profilePic);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('エラー', 'プロフィールの読み込みに失敗しました');
    }
  };

  const handleImageSelect = (file: any) => {
    setSelectedImage(file);
    console.log('File:', file);
    if (file && file.uri) {
      setImageUri(file.uri);
    } else if (file) {
      setImageUri(file);
    } else {
      setImageUri(null);
    }
  };

  const handleUpdate = async () => {
    try {
      setLoading(true);
      let profilePictureKey = null;

      // If there's a new image selected, upload it to server
      if (selectedImage) {
        try {
          const fileSize = selectedImage.fileSize || 0;
          console.log('File size:', fileSize);
          // Create form data
          const formData = new FormData();
          const imageData = {
            uri: selectedImage.uri,
            type: selectedImage.type || 'image/jpeg',
            name: selectedImage.fileName || 'image.jpg',
          };
          console.log('Image data being sent:', imageData);
          formData.append('image', imageData);

          // Upload to server
          const uploadUrl = `${HOSTNAME}upload/image`;
          console.log('Sending request to:', uploadUrl);

          const response = await fetch(uploadUrl, {
            method: 'POST',
            body: formData,
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          console.log('Response status:', response.status);
          if (!response.ok) {
            const errorText = await response.text();
            console.error('Upload failed with response:', errorText);
            let errorMessage = 'ファイルのアップロードに失敗しました';
            try {
              const errorJson = JSON.parse(errorText);
              if (errorJson.error && errorJson.error.includes('bucket')) {
                errorMessage =
                  'サーバーの設定エラーが発生しました。管理者にお問い合わせください。';
              }
            } catch (e) {
              // If error text is not JSON, use the default message
            }
            throw new Error(errorMessage);
          }

          const data = await response.json();
          console.log('Upload response:', data);
          profilePictureKey = data.url;
        } catch (uploadError: any) {
          Alert.alert('エラー', uploadError.message);
          return;
        }
      }
      console.log('Profile Picture Key:', profilePictureKey);

      const updateData = {
        displayName: displayName.trim(),
        profilePictureKey: profilePictureKey,
      };
      console.log('Update Data:', updateData);

      const response = await UpdateProfileApi(updateData);
      console.log('Update Response:', response);
      if (response?.data) {
        dispatch(setUser(response.data));
        // Update the image URI with the presigned URL from the response
        if (response.data.profilePicture) {
          console.log(
            'Setting image URI from response:',
            response.data.profilePicture,
          );
          setImageUri(response.data.profilePicture);
        }
        Alert.alert('成功', 'プロフィールが更新されました');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('エラー', 'プロフィールの更新に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.shadowContainer}>
      {/* Background Shadows */}
      <View style={[styles.shadow, styles.shadow1]} />
      <View style={[styles.shadow, styles.shadow2]} />

      {/* Card Content */}
      <View style={styles.card}>
        <ProfilePicture
          modalVisible={modalVisible}
          setModalVisible={setModalVisible}
          imageUri={imageUri}
          setImageUri={handleImageSelect}
        />

        <TextField
          placeholder="表示名（最大20文字）"
          onChange={setDisplayName}
          width={wp(80)}
          value={displayName}
        />

        <View style={{width: '100%'}}>
          <PrimaryButton
            text={'更新'}
            backgroundColor={colors.white}
            width={'100%'}
            borderColor={colors.primary}
            textColor={colors.primary}
            onPress={handleUpdate}
            icon={false}
            iconSource={null}
            iconSourceRight={null}
            disabled={loading}
          />
        </View>
      </View>
    </View>
  );
};

export default ProfileCard;

const styles = StyleSheet.create({
  shadowContainer: {
    position: 'relative',
    marginVertical: 16,
    marginHorizontal: 24,
  },
  shadow: {
    ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
    borderRadius: 24,
  },
  shadow1: {
    shadowColor: 'rgba(0, 0, 0, 0.08)',
    backgroundColor: '#fff',
    shadowOpacity: 1,
    shadowOffset: {width: 0, height: 0},
    shadowRadius: 10,
    elevation: 5, // For Android shadow
  },
  shadow2: {
    shadowColor: 'rgba(0, 116, 255, 0.05)',
    backgroundColor: '#fff',
    shadowOpacity: 1,
    shadowOffset: {width: 0, height: 0},
    shadowRadius: 25,
    elevation: 5, // For Android shadow
  },
  card: {
    flexDirection: 'column',
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 24,
    rowGap: 16,
  },
});
