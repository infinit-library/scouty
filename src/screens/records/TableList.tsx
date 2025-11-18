import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Header from '../../components/common/Header';
import EditableDate from '../../components/sections/grades/EditableDate';
import MonthSelector from '../../components/sections/grades/MonthSelector';
import SimpleTable from '../../components/sections/tableList/Simpletable';
import { colors } from '../../constants/colors';
import { getFormRecordsApi } from '../../api/FormRecordApi';


const RightElement = () => {
    return (
        <TouchableOpacity style={styles.moreButton} onPress={() => { }} activeOpacity={0.7}>
            <Text style={{ fontSize: 12, color: colors.primary }}>報酬確認</Text>
        </TouchableOpacity>
    );
};



const TableList = () => {
    console.log("TableList");
    const navigation = useNavigation();
    const [selectedDate, setSelectedDate] = React.useState(new Date());
    const [records, setRecords] = React.useState<any>([]);


    
    React.useEffect(() => {
        const fetchRecords = async () => {
            const response = await getFormRecordsApi();
            // Filter records based on selected date
            const filteredRecords = response.data.filter((record: any) => {
                const recordDate = new Date(record.createdAt);
                console.log("recordDate", recordDate);
                return (
                    recordDate.getMonth() === selectedDate.getMonth() &&
                    recordDate.getFullYear() === selectedDate.getFullYear()
                );
            });
            console.log("filteredRecords    ", filteredRecords);
            setRecords(filteredRecords);
            console.log("filtered records", filteredRecords);
        };
        fetchRecords();
    }, [selectedDate]);
    return (
        <SafeAreaView style={styles.container}>
            <Header heading='掲示板に投稿' rightElement={<RightElement />} />
            <MonthSelector value={selectedDate} onChange={setSelectedDate} />

            <EditableDate />

            <SimpleTable data={records} />

        </SafeAreaView>
    )
}

export default TableList

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    moreButton: {
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
})