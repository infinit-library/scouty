import { View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput, KeyboardAvoidingView, Platform } from 'react-native'
import React, { useEffect } from 'react'
import { colors } from '../../constants/colors'
import Header from '../../components/common/Header'
import PrimaryButton from '../../components/buttons/primaryButton'
import { useNavigation, useRoute } from '@react-navigation/native'
import IDUpload from '../../components/sections/signup/IDUpload'
import { addStoreBulletinApi, editStoreBulletinApi, uploadImageToS3 } from '../../api/StoreSearchApi'

const PostBulletin = () => {
    const route = useRoute();
    // storeId and an optional bulletin
    const { storeId, bulletin } = route.params as { storeId: string; bulletin?: any };

    const navigation = useNavigation();
    const [modalVisible, setModalVisible] = React.useState(false);
    const [image, setImage] = React.useState(null);
    const [heading, setHeading] = React.useState('');
    const [description, setDescription] = React.useState('');

    const handleSubmit = async () => {
        try {
            const imageURI = await uploadImageToS3(image?.fileName.split('.')[0], image?.fileName.split('.').pop(), image?.base64);
            const res = await addStoreBulletinApi(
                storeId,
                {
                    title: heading,
                    description: description,
                    image: imageURI,
                })

            navigation.goBack();

        } catch (error) {
            console.log('Error uploading image:', error);
        }
    }

    const handleEdit = async () => {
        try {
            // If the image is not changed, use the existing image URL
            const imageURI = image?.base64 ? await uploadImageToS3(image?.fileName.split('.')[0], image?.fileName.split('.').pop(), image?.base64) : bulletin.image;
            // const imageURI = await uploadImageToS3(image?.fileName.split('.')[0], image?.fileName.split('.').pop(), image?.base64);
            const res = await editStoreBulletinApi(
                storeId,
                bulletin._id,
                {
                    title: heading,
                    description: description,
                    image: imageURI,
                })

            navigation.goBack();
        } catch (error) {
            console.log('Error uploading image:', error);
        }

    }

    useEffect(() => {

        console.log('bulletin', bulletin);

        if (bulletin) {
            setHeading(bulletin.title);
            setDescription(bulletin.description);
            setImage({ uri: bulletin.presignedImageUrl });
        }
    }
        , [bulletin]);

    return (
        <SafeAreaView style={styles.container}>
            <Header
                heading='掲示板に投稿' />


            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={4}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    style={{ flex: 1, paddingHorizontal: 20 }}
                >

                    <IDUpload modalVisible={modalVisible} setModalVisible={setModalVisible} imageUri={image} setImageUri={setImage} needHeading={false} />

                    <TextInput
                        placeholder='タイトル'
                        multiline={false}
                        numberOfLines={1}
                        style={styles.HeadingInput}
                        placeholderTextColor={colors.grayAlpha20}
                        selectionColor={colors.primary}
                        textAlignVertical='top'
                        textAlign='left'
                        autoCapitalize='none'
                        autoCorrect={false}
                        autoComplete='off'
                        autoFocus={false}
                        maxLength={50}
                        onChangeText={(text) => {
                            setHeading(text);
                        }
                        }
                        value={heading}
                    />

                    {/* description */}
                    <TextInput
                        placeholder='本文を入力'
                        multiline={true}
                        style={styles.descriptionInput}
                        placeholderTextColor={colors.grayAlpha20}
                        selectionColor={colors.primary}
                        textAlignVertical='top'
                        textAlign='left'
                        autoCapitalize='none'
                        autoCorrect={false}
                        autoComplete='off'
                        autoFocus={false}
                        maxLength={500}
                        onChangeText={(text) => {
                            setDescription(text);
                        }
                        }
                        value={description}
                    />
                </ScrollView>

                <View style={styles.confirmButton}>
                    <PrimaryButton
                        text={'投稿する'}
                        onPress={() => {
                            if (bulletin) {
                                handleEdit();
                            } else {
                                handleSubmit();
                            }
                        }
                        }
                        disabled={heading.length === 0 || description.length === 0 || image === null}
                        icon={false}
                        iconSource={null}
                        iconSourceRight={null}
                        backgroundColor={colors.primary}
                        borderColor={colors.primary}
                        textColor={colors.white}
                    />
                </View>

            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

export default PostBulletin

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    HeadingInput: {
        fontSize: 24,
        fontWeight: '700',
        marginTop: 16,
    },
    descriptionInput: {
        flex: 1,
        fontSize: 14,
        fontWeight: '400',
        marginTop: 16,
    },
    confirmButton: {
        width: '100%',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        paddingHorizontal: 24,
    },
})