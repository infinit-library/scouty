import { View, Text, SafeAreaView, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, InputAccessoryView, Keyboard, KeyboardAvoidingViewProps } from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SelectList } from 'react-native-dropdown-select-list';
import DatePicker from 'react-native-date-picker';
import Header from '../../components/common/Header';
import { AddBulletinApi, EditBulletinApi, GetBulletinImagePresignedUrlApi } from '../../api/BulletinApi';
import { getTitleByValue, getValueByTitle } from '.';
import AddDescription from '../../components/sections/bulletinBoard/AddDescription';
import ImagePickerComponent from '../../components/common/ImagePicker';



const data = [
    { key: '2', value: 'お知らせ' },
    { key: '3', value: '相談' },
    { key: '4', value: '重要' },
]

type RouteParams = {
    bulletin: {
        bulletinType: string;
        title: string;
        description: string;
        publishDate: Date;
        publishTime: Date;
        status:string
    } | undefined;
    // Add other parameters if needed
};



const AddBulletin = () => {

    const navigation = useNavigation();
    const [category, setCategory] = React.useState<string>('なし')
    const [date, setDate] = React.useState<Date | null>(null);
    const [time, setTime] = React.useState<Date | null>(null);
    const [openDate, setOpenDate] = React.useState<boolean>(false);
    const [openTime, setOpenTime] = React.useState<boolean>(false);
    const [heading, setHeading] = React.useState<string>('');
    const [description, setDescription] = React.useState<string>('');
    const [disabled, setDisabled] = React.useState<boolean>(true);
    const route = useRoute();
    // Extracting the optional id parameter from the route
    const bulletin = (route.params as RouteParams) || '';
    const [cursorPosition, setCursorPosition] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
    const descriptionInputRef = useRef<TextInput>(null); // Ref to control TextInput selection
    const inputAccessoryViewID = 'bulletinInputAccessoryViewID';
    
    const [isKeyboardVisible, setKeyboardVisible] = useState(false);
    const [mentionedUser,setMentionedUser]=useState<any>([])
    const [selectedImages, setSelectedImages] = useState<any[]>([]);
    const [uploadedImageKeys, setUploadedImageKeys] = useState<string[]>([]);

    // Add new state for temporary date/time selection
    const [tempDate, setTempDate] = useState<Date | null>(null);
    const [tempTime, setTempTime] = useState<Date | null>(null);

    useEffect(() => {
        if (bulletin && bulletin.bulletin) {
            const bulletinApiType = bulletin.bulletin.bulletinType;
            console.log("bulletinApiType", bulletinApiType);
            const bulletinDisplayType = getTitleByValue(bulletinApiType);
            console.log("bulletinDisplayType", bulletinDisplayType);
            const selectedOption = data.find(item => item.value === bulletinDisplayType);
            console.log("bulletin.bulletin.status", bulletin.bulletin.status);
            console.log
            if (selectedOption) {
                setCategory(selectedOption.value );
            }

            const initialDescription = bulletin.bulletin.description || '';
            setHeading(bulletin.bulletin.title || '');
            setDescription(initialDescription);
            setDate(bulletin.bulletin.publishDate&&bulletin.bulletin.status=== "no-expire" ? null : new Date(bulletin.bulletin.publishDate));
            setTime(bulletin.bulletin.publishTime&&bulletin.bulletin.status==="no-expire"  ? null: new Date(bulletin.bulletin.publishTime) );
            setTempDate(date);
            setTempTime(time);
            
            // Load existing images if any
            if (bulletin.bulletin.images && bulletin.bulletin.images.length > 0) {
                const existingImages = bulletin.bulletin.images.map((imageUrl: string, index: number) => ({
                    uri: imageUrl,
                    fileName: `existing_image_${index}.jpg`,
                    fileType: 'image/jpeg',
                    s3Key: imageUrl.split('/').pop() || '', // Extract key from URL
                }));
                setSelectedImages(existingImages);
                // For editing, we assume images are already uploaded
                setUploadedImageKeys(bulletin.bulletin.images.map((url: string) => url.split('/').pop() || ''));
            }

            setTimeout(() => {
                if (descriptionInputRef.current) {
                    descriptionInputRef.current.setNativeProps({
                        selection: { start: initialDescription.length, end: initialDescription.length },
                    });
                }
            }, 0);
            setCursorPosition({ start: initialDescription.length, end: initialDescription.length });
        } else {
            // Reset fields if bulletin is null (e.g., creating a new one)
            setCategory(data[0].value); // Reset to default
            setHeading('');
            setDescription('');
            setDate(null);
            setTime(null);
            setTempDate(null);
            setTempTime(null);
            setCursorPosition({ start: 0, end: 0 });
            setSelectedImages([]);
            setUploadedImageKeys([]);
        }
    }, [bulletin]); // Rerun when the bulletin prop changes

    useEffect(() => {
        const isFormValid = heading.trim() !== '' && description.trim() !== '' && category !== 'なし';
        const now = new Date();
        
        // Check if date and time are set
        const isDateTimeValid = category === '有効期限なし' || 
            (date && time && new Date(
                date.getFullYear(),
                date.getMonth(),
                date.getDate(),
                time.getHours(),
                time.getMinutes(),
                0
            ).getTime() > now.getTime());

        setDisabled(!(isFormValid && isDateTimeValid));
    }, [heading, description, category, date, time]);

    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            'keyboardDidShow',
            () => {
                setKeyboardVisible(true);
            }
        );
        const keyboardDidHideListener = Keyboard.addListener(
            'keyboardDidHide',
            () => {
                setKeyboardVisible(false);
            }
        );

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
        };
    }, []);

    const handleSubmit = async () => {
        try {
            console.log('Selected category:', category);
            console.log("Mentioned Users:", JSON.stringify(mentionedUser, null, 2));
            const bulletinType = getValueByTitle(category);
            console.log('Bulletin type:', bulletinType);
            if (!bulletinType) {
                throw new Error('Invalid bulletin type');
            }

            // Set a far future date (10 years from now) for no expiration bulletins
            const farFutureDate = new Date();
            farFutureDate.setFullYear(farFutureDate.getFullYear() + 10);
console.log(date,time)
            const res = await AddBulletinApi({
                bulletinType,
                title: heading,
                description: description,
                publishDate: date === null ? farFutureDate.toISOString() : date?.toISOString() || '',
                publishTime: time === null ? farFutureDate.toISOString() : time?.toISOString() || '',
                mentionedUser: mentionedUser,
                images: uploadedImageKeys,
                status:date===null ?"no-expire":"expire"
            });

            navigation.goBack();
            navigation.goBack();
            console.log(res);
        } catch (error: any) {
            console.log(error.response?.data?.error);
        }
    };

    const handleEdit = async () => {
        try {
            const bulletinType = getValueByTitle(category);
            if (!bulletinType) {
                throw new Error('Invalid bulletin type');
            }

            // Set a far future date (10 years from now) for no expiration bulletins
            const farFutureDate = new Date();
            farFutureDate.setFullYear(farFutureDate.getFullYear() + 10);

            const res = await EditBulletinApi(
                bulletin.bulletin._id,
                {
                    bulletinType,
                    title: heading,
                    description: description,
                    publishDate: bulletinType === 'no-expiration' ? farFutureDate.toISOString() : date?.toISOString() || '',
                    publishTime: bulletinType === 'no-expiration' ? farFutureDate.toISOString() : time?.toISOString() || '',
                    images: uploadedImageKeys,
                });

            navigation.goBack();
            navigation.goBack();
        } catch (error) {
            console.log(error.response.data.error);
        }
    }

    const handleDonePress = () => {
        Keyboard.dismiss();
    };

    const renderKeyboardToolbar = () => {
        if (Platform.OS === 'ios') {
            return (
                <InputAccessoryView nativeID={inputAccessoryViewID}>
                    <View style={styles.inputAccessoryView}>
                        <TouchableOpacity onPress={handleDonePress} style={styles.doneButton}>
                            <Text style={styles.doneButtonText}>完了</Text>
                        </TouchableOpacity>
                    </View>
                </InputAccessoryView>
            );
        }

        if (Platform.OS === 'android' && isKeyboardVisible) {
            return (
                <View style={[styles.inputAccessoryView, styles.androidInputAccessoryView]}>
                    <TouchableOpacity onPress={handleDonePress} style={styles.doneButton}>
                        <Text style={styles.doneButtonText}>完了</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        return null;
    };

    const handleDateConfirm = (selectedDate: Date) => {
        setOpenDate(false);
        setDate(selectedDate);
        setTempDate(selectedDate);
    };

    const handleTimeConfirm = (selectedTime: Date) => {
        setOpenTime(false);
        setTime(selectedTime);
        setTempTime(selectedTime);
    };

    const handleDateCancel = () => {
        setOpenDate(false);
        setTempDate(date);
    };

    const handleTimeCancel = () => {
        setOpenTime(false);
    console.log(time)
        setTempTime(time);
    };

    const handleImageUpload = async (fileName: string, fileType: string) => {
        try {
            const response = await GetBulletinImagePresignedUrlApi(fileName, fileType);
            return response;
        } catch (error) {
            console.error('Error getting presigned URL:', error);
            throw error;
        }
    };

    const handleImageUploaded = (imageKey: string) => {
        setUploadedImageKeys(prev => [...prev, imageKey]);
    };

    return (
        <SafeAreaView style={styles.container}>
            {renderKeyboardToolbar()}
            {/* header */}
            <Header heading='掲示板に投稿'
                onBackPress={() => navigation.goBack()} />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <View style={styles.contentContainer}>

                    {/* Category */}
                    <View style={styles.categoryWrapper}>
                        <View style={styles.categoryContainer}>
                            <Text style={styles.text}>カテゴリ</Text>
                            <SelectList
                                placeholder='なし'
                                setSelected={(val: any) => {
                                    const selectedItem = data.find(item => item.value === val);
                                    if (selectedItem) {
                                        setCategory(selectedItem.value);
                                    }
                                }}
                                data={data}
                                search={false}
                                arrowicon={
                                    <View style={styles.dropdownIcon}>
                                        <Icons.Dropdown />
                                    </View>
                                }
                                save="value"
                                dropdownStyles={styles.dropdownStyles}
                                boxStyles={styles.boxStyles}
                                inputStyles={styles.inputStyles}
                                dropdownTextStyles={styles.dropdownTextStyles}
                                defaultOption={data.find(item => item.value === category) || data[0]}
                            />
                        </View>
                    </View>

                    {/* date time */}
                    <View style={styles.dateTimeSection}>
                        <Text style={styles.text}>掲載期間</Text>
                        <View style={styles.DateTimeContainer}>
                            <TouchableOpacity style={[styles.boxStyles, styles.dateButton]} activeOpacity={0.8} onPress={() => setOpenDate(true)}>
                                <Text style={styles.inputStyles}>
                                    {date ? new Intl.DateTimeFormat('ja-JP', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric',
                                    }).format(date) : '日付を選択'}
                                </Text>
                                <View style={styles.dropdownIcon}>
                                    <Icons.Dropdown />
                                </View>
                            </TouchableOpacity>
                            <DatePicker
                                theme='light'
                                modal
                                open={openDate}
                                date={tempDate || new Date()}
                                onConfirm={handleDateConfirm}
                                onCancel={handleDateCancel}
                                mode="date"
                                locale="ja"
                                minimumDate={new Date()}
                            />

                            <TouchableOpacity style={[styles.boxStyles, styles.dateButton]} activeOpacity={0.8} onPress={() => {
                                setTempDate(date);
                                setOpenTime(true);
                            }}>
                                <Text style={styles.inputStyles}>
                                    {time ? new Intl.DateTimeFormat('ja-JP', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    }).format(time) : '時間を選択'}
                                </Text>
                                <View style={styles.dropdownIcon}>
                                    <Icons.Dropdown />
                                </View>
                            </TouchableOpacity>
                            <DatePicker
                                theme='light'
                                modal
                                open={openTime}
                                date={tempTime || new Date()}
                                onConfirm={handleTimeConfirm}
                                onCancel={handleTimeCancel}
                                mode="time"
                                locale="ja"
                            />

                        </View>

                    </View>

                    {/* Heading */}
                    <View style={styles.line} />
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
                        }}
                        value={heading}
                        inputAccessoryViewID={inputAccessoryViewID}
                    />

                    {/* description */}
                    <AddDescription
                        description={description}
                        setDescription={setDescription}
                        cursorPosition={cursorPosition}
                        setCursorPosition={setCursorPosition}
                        descriptionInputRef={descriptionInputRef}
                        setMentionedUser={setMentionedUser}
                    />

                    {/* Image picker - moved right after description */}
                    <View style={styles.imageSection}>
                        <ImagePickerComponent
                            images={selectedImages}
                            setImages={setSelectedImages}
                            maxImages={5}
                            onImageUpload={handleImageUpload}
                            onImageUploaded={handleImageUploaded}
                        />
                    </View>
                </View>

                {/* button */}
                <View style={styles.submitButtonContainer}>
                    <TouchableOpacity
                        style={[
                            styles.submitButton
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                            if (bulletin && bulletin.bulletin) {
                                handleEdit();
                            } else {
                                handleSubmit();
                            }
                        }}
                    >
                        <Text style={styles.buttontext}>投稿する</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

export default AddBulletin;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        backgroundColor: colors.background,
    },
    text: {
        fontSize: 14,
        fontWeight: '400',
    },
    contentContainer: {
        flex: 1,
        backgroundColor: colors.white,
        paddingHorizontal: 24,
        paddingVertical: 24,
    },
    categoryWrapper: {
        zIndex: 9999,
        elevation: 9999,
        position: 'relative',
        marginBottom: 12,
    },
    categoryContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 9999,
        elevation: 9999, // Android用のz-index
    },
    dateTimeSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        zIndex: 1, // 低いz-indexでカテゴリプルダウンの下に表示
        elevation: 1, // Android用のz-index
    },
    dropdownStyles:
    {
        position: 'absolute',
        top: 32,
        left: 0,
        right: 0,
        zIndex: 10000,
        backgroundColor: colors.blue5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.blue5,
        elevation: 10000, // Android用のz-index
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    boxStyles: {
        backgroundColor: colors.blue5,
        borderColor: colors.blue5,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    inputStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
        minWidth: 52,
    },
    dropdownTextStyles: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '500',
    },
    dropdownIcon: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dateButton: {
        columnGap: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    DateTimeContainer: {
        flexDirection: 'row',
        columnGap: 8,
        alignItems: 'center',
    },
    HeadingInput: {
        fontSize: 24,
        fontWeight: '700',
        marginTop: 16,
    },
    submitButtonContainer: {
        paddingHorizontal: 24,
        paddingTop: 16,
        backgroundColor: colors.white,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
    },
    submitButton: {
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
        paddingVertical: 16,
        paddingHorizontal: 24,
    },
    line: {
        borderBottomWidth: 1,
        borderBottomColor: colors.grayAlpha10,
        marginTop: 16,
    },
    buttontext: {
        color: colors.white,
        fontSize: 14,
        fontWeight: '700',
    },
    submitButtonDisabled: {
        backgroundColor: colors.blue30, // Use a lighter color to indicate the button is disabled
    },
    inputAccessoryView: {
        backgroundColor: colors.blue5,
        borderTopWidth: 1,
        borderTopColor: colors.grayAlpha10,
        paddingHorizontal: 16,
        paddingVertical: 8,
        alignItems: 'flex-end',
    },
    androidInputAccessoryView: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 999,
    },
    doneButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    doneButtonText: {
        color: colors.primary,
        fontSize: 16,
        fontWeight: '600',
    },
    imageSection: {
        marginTop: 8,
    },
});
