import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity } from 'react-native';
import React, { use, useEffect, useState } from 'react';
import { colors } from '../../../constants/colors';
import { FULL_WIDTH } from '../../../constants/gap';
import { ProgressChart } from 'react-native-chart-kit';
import PrimaryButton from '../../buttons/primaryButton';
import { useNavigation } from '@react-navigation/native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { Icons } from '../../../constants/Icons';
import GradeGoalCard from './GradeGoalCard';
import { getFormRecordsApi } from '../../../api/FormRecordApi';
import { createGradeApi, getGradesApi } from '../../../api/GradeApi';

const chartData = {
    data: [0.68],
};


const GradesData = ({ data ,yearlyRecord,previousMonthRecord,targetNumber,selectedDate}: { data: any,yearlyRecord:any,previousMonthRecord:any,targetNumber:any,selectedDate:any }) => {
    const navigation = useNavigation();
    const [successfulScout, setSuccessfulScout] = React.useState<number>(data.length);
    const [targetScout, setTargetScout] = React.useState<number>(targetNumber||0);
    const [achievementRate, setAchievementRate] = React.useState<number>(0);
    const [totalMonthScout, setTotalMonthScout] = React.useState<number>(0);
    const [monthlyScoutPercentage, setMonthlyScoutPercentage] = React.useState<number>(0);
    const [modalVisible, setModalVisible] = useState(false);
    const [targetNumberState, setTargetNumberState] = useState(String(targetNumber||0));
console.log("data",data)
    useEffect(() => {
        setTargetScout(targetNumber || 0);
        setTargetNumberState(String(targetNumber || 0));
    }, [targetNumber]);
    const getMonthParamStartDate = (date: Date) => {
        const m = (date.getMonth() + 1).toString().padStart(2, '0');
        return `${m}`;   
      };
      const getYearParam = (date: Date) => {
        const y = date.getFullYear();
        return `${y}`;
      };
    useEffect(() => {
        const achievementRates = targetScout > 0 ? (data.length/targetScout)*100 : 0;
        const monthOverMonth = previousMonthRecord === 0 
            ? 0  // If previous month was 0, show 0%
            : (data.length/previousMonthRecord)*100;
        setMonthlyScoutPercentage(monthOverMonth);
        setAchievementRate(achievementRates);    
    }, [data]); 

    const handleSaveTarget = async () => {
        const newTarget = parseInt(targetNumberState);
        try {
            const response = await createGradeApi({targetNumber:newTarget,month:getMonthParamStartDate(selectedDate),year:getYearParam(selectedDate)});
            setTargetScout(response.targetNumber)
            setTargetNumberState(String(response.targetNumber))
            setModalVisible(false)
        } catch (error) {
            console.error('Error updating grade:', error);
        }
    };
    console.log("achievementRate",achievementRate)

    return (
        <ScrollView>
            <View style={styles.shadowContainer}>
                {/* Background Shadows */}
                {/* These shadow views seem intended to create a layered shadow effect */}
                <View style={[styles.shadow, styles.shadow1]} />
                <View style={[styles.shadow, styles.shadow2]} />

                {/* Card Content */}
                <View style={[styles.card, { overflow: 'hidden' }]}>
                    <Text style={styles.heading}>スカウト成功数</Text>
                    <Text style={styles.heading}>{      data.length}</Text>
                    <Text style={styles.dateText}>{selectedDate.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' })}</Text>

                    <ProgressChart
                        data={{
                            data:[
                                targetScout > 0
                                    ? Math.min(data.length / targetScout, 1)
                                    : 0
                            ],
                        }}
                        width={FULL_WIDTH}
                        height={250}
                        strokeWidth={28}
                        radius={110}
                        chartConfig={{
                            backgroundColor: colors.background,
                            backgroundGradientFrom: colors.background,
                            backgroundGradientTo: colors.background,
                            color: (opacity = 1) => `rgba(0, 116, 255, ${opacity + 0.16})`,
                            decimalPlaces: 0,
                        }}

                        hideLegend={true}
                    />
                    <View style={styles.chartData}>
                        <Text style={styles.chartHeading}>{data.length}</Text>
                        <Text style={styles.chartText}>目標：{targetScout}</Text>
                        <Text style={styles.chartText}>達成率：{isFinite(achievementRate) ? achievementRate.toFixed(2) : "-"}%</Text>
                    </View>


                    <View style={{ marginTop: 16, zIndex: 2 }}>
                        <PrimaryButton
                            text={"目標を編集"}
                            backgroundColor={colors.white}
                            width={wp(28)}
                            borderColor={colors.primary}
                            textColor={colors.primary}
                            onPress={() => setModalVisible(true)}
                            icon={false}
                            iconSource={null}
                            iconSourceRight={null}
                            disabled={false}
                        />
                    </View>

                </View>
            </View>

            <View style={styles.shadowContainer}>
                {/* Background Shadows */}
                {/* These shadow views seem intended to create a layered shadow effect */}
                <View style={[styles.shadow, styles.shadow1]} />
                <View style={[styles.shadow, styles.shadow2]} />

                {/* Card Content */}
                <View style={[styles.card, { paddingVertical: 16, rowGap: 16 }]}>

                    <GradeGoalCard icon={<Icons.DoubleTick />} title="スカウト成功数" value={String(yearlyRecord)||"0"} />
                    <GradeGoalCard icon={<Icons.Board />} title="先月のスカウト数" value={String(previousMonthRecord)||"0"} />
                    <GradeGoalCard icon={<Icons.Graph />} title="先月比" value={String(monthlyScoutPercentage)+"%"||"0"} />
                </View>
            </View>

            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>目標数を設定</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Icons.Close />
                            </TouchableOpacity>
                        </View>
                        
                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>目標数</Text>
                            <TextInput
                                style={styles.input}
                                value={targetNumberState}
                                onChangeText={setTargetNumberState}
                                keyboardType="numeric"
                                placeholder="目標数を入力"
                                placeholderTextColor={colors.grayAlpha80}
                            />
                        </View>

                        <View style={styles.buttonContainer}>
                            <PrimaryButton
                                text="保存"
                                backgroundColor={colors.primary}
                                width={wp(80)}
                                borderColor={colors.primary}
                                textColor={colors.white}
                                onPress={handleSaveTarget}
                                icon={false}
                                iconSource={null}
                                iconSourceRight={null}
                                disabled={false}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    )
}

export default GradesData

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginVertical: 8,
        marginHorizontal: 24,
        width: FULL_WIDTH - (24 * 2),
        alignSelf: 'center',
    },
    shadow: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 24,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 10,
        elevation: 5,
    },
    shadow2: {
        shadowColor: 'rgba(0, 116, 255, 0.05)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 25,
        elevation: 5,
    },
    card: {
        position: 'relative',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 24,
        borderRadius: 24,
        elevation: 6,
        zIndex: 1,
    },
    heading: {
        fontSize: 16,
        fontWeight: '900',
        color: colors.gray80,
        marginBottom: 8,
    },
    dateText: {
        fontSize: 14,
        fontWeight: '400',
        color: colors.grayAlpha80,
        marginBottom: 16,
    },
    chartData: {
        flexDirection: 'column',
        marginTop: 16,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    chartHeading: {
        fontSize: 48,
        fontWeight: '900',
        color: colors.gray100,
        marginBottom: 8,
    },
    chartText: {
        fontSize: 14,
        fontWeight: '400',
        color: colors.grayAlpha80,
        marginBottom: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: colors.white,
        borderRadius: 24,
        padding: 24,
        width: '90%',
        maxWidth: 400,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.grayAlpha100,
    },
    inputContainer: {
        marginBottom: 24,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.grayAlpha100,
        marginBottom: 8,
    },
    input: {
        fontSize: 16,
        backgroundColor: colors.blue5,
        color: colors.grayAlpha100,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        width: '100%',
    },
    buttonContainer: {
        alignItems: 'center',
    },
})