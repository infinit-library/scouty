import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import React from 'react'
import { useNavigation } from '@react-navigation/native';
import { Icons } from '../../constants/Icons';
import { colors } from '../../constants/colors';

interface HeaderProps {
    heading: string;
    rightElement?: React.ReactNode;
    onBackPress?: () => void;  // New optional prop
}

const Header = ({ heading, rightElement, onBackPress }: HeaderProps) => {

    const navigation = useNavigation();

    const handleBackPress = () => {
        if (onBackPress) {
            onBackPress();  // Call custom function (e.g., save memo)
        } else {
            navigation.goBack(); // Default back navigation
        }
    };

    return (
        <View style={styles.headerConatiner}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity style={styles.backButton} activeOpacity={0.8} onPress={handleBackPress}>
                    <Icons.Back />
                </TouchableOpacity>
                <Text style={styles.heading}>{heading}</Text>
            </View>

            {rightElement}
        </View >
    )
}

export default Header;

const styles = StyleSheet.create({
    headerConatiner: {
        paddingHorizontal: 24,
        columnGap: 16,
        flexDirection: 'row',
        marginBottom: 16,
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    heading: {
        fontSize: 20,
        fontWeight: '600',
    },
    backButton: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.white,
    },
})