import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import React from 'react'
import DatePicker from 'react-native-date-picker';
import { colors } from '../../constants/colors';
import { Icons } from '../../constants/Icons';

interface DateFieldProps {
    date: Date;
    setDate: (date: Date) => void;
}

const DateField = ({ date, setDate }: DateFieldProps) => {
    const [openDate, setOpenDate] = React.useState(false);
    const [selected, setSelected] = React.useState(false);

    return (
        <View>
            <TouchableOpacity
                style={[styles.boxStyles, styles.dateButton]}
                activeOpacity={0.8}
                onPress={() => setOpenDate(true)}
            >
                <Text style={[styles.inputStyles, !selected && { color: colors.blue40 }]}>
                    {selected
                        ? new Intl.DateTimeFormat('ja-JP', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                        }).format(date)
                        : '生年月日'}
                </Text>
                <View style={styles.dropdownIcon}>
                    <Icons.Dropdown />
                </View>
            </TouchableOpacity>
            <DatePicker
                theme='light'
                modal
                open={openDate}
                date={date}
                onConfirm={(selectedDate) => {
                    setOpenDate(false);
                    setDate(selectedDate);
                    setSelected(true);
                }}
                onCancel={() => {
                    setOpenDate(false);
                }}
                mode="date"
                locale="ja"
            />
        </View>
    )
}

export default DateField;

const styles = StyleSheet.create({
    boxStyles: {
        backgroundColor: colors.blue5,
        borderColor: colors.blue5,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 13,
    },
    dateButton: {
        columnGap: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    inputStyles: {
        color: colors.grayAlpha100,
        fontSize: 16,
        minWidth: 52,
    },
    dropdownIcon: {
        width: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
})
