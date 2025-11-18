import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors'
import { Icons } from '../../../constants/Icons'


interface Props {
    icon: React.ElementType
    title: string
    value: string
}

const GradeGoalCard = ({ icon, title, value }: Props) => {
    return (
        <View style={styles.dataCard}>
            <View style={styles.iconContainer}>
                {icon}
            </View>

            <View style={styles.textContainer}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.value}>{value}</Text>
            </View>
        </View>
    )
}

export default GradeGoalCard

const styles = StyleSheet.create({
    dataCard: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 100,
        backgroundColor: colors.blue5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
        marginLeft: 20,
    },
    title: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.grayAlpha40,
    },
    value: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.gray80,
    },
})