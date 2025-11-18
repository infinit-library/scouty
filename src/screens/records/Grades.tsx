import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  ScrollView,
} from 'react-native';
import React, {useEffect} from 'react';
import {Icons} from '../../constants/Icons';
import Header from '../../components/common/Header';
import {colors} from '../../constants/colors';
import MonthSelector from '../../components/sections/grades/MonthSelector';
import EditableDate from '../../components/sections/grades/EditableDate';
import SubSections from '../../components/sections/bulletinBoard/SubSections';
import GradesData from '../../components/sections/grades/GradesData';
import RequestForm from '../../components/sections/grades/RequestForm';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import AddBulletin from '../../components/sections/bulletinBoard/AddBulletin';
import Attendance from '../../components/sections/grades/Attendance';
import axiosClient from '../../../AxiosClient';
import {getFormRecordsApi} from '../../api/FormRecordApi';
import {getallrecordsApi} from '../../api/AttendanceApi';
import { getGradesApi } from '../../api/GradeApi';
const RightElement = ({setReward}: {setReward: (value: boolean) => void}) => {
  return (
    <TouchableOpacity
      style={styles.moreButton}
      onPress={() => setReward(true)}
      activeOpacity={0.7}>
      <Text style={{fontSize: 10, color: colors.primary}}>報酬確認</Text>
    </TouchableOpacity>
  );
};

const options = [
  {
    id: 0,
    title: '成績',
  },
  {
    id: 1,
    title: '依頼表',
  },
  {
    id: 2,
    title: '勤怠',
  },
];

const Grades = () => {
  const navigation = useNavigation();
  const [selectedOption, setSelectedOption] = React.useState<any>(options[0]);
  const [loading, setLoading] = React.useState(false);
  const [reward, setReward] = React.useState(false);
  const [payroll, setPayroll] = React.useState<any>(null);
  const [payrollLoading, setPayrollLoading] = React.useState(false);
  const [payrollError, setPayrollError] = React.useState<any>(null);
  const [selectedDate, setSelectedDate] = React.useState(new Date());
  const [yearlyRecords, setYearlyRecords] = React.useState<any>(0);
  const [previousMonthRecords,setPreviousMonthRecords]=React.useState<any>(0)
  const [records, setRecords] = React.useState<any>([]);
  const [allAttendance,setAllAttendance]=React.useState<any>([])
  const [targetNumber,setTargetNumber]=React.useState<any>(0)
  // Helper to format YYYYMM for API
  const getMonthParam = (date: Date) => {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${y}${m}`;
  };
  const getMonthParamStartDate = (date: Date) => {
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${m}`;   
  };
  const getYearParam = (date: Date) => {
    const y = date.getFullYear();
    return `${y}`;
  };
  useEffect(() => {
    console.log("selectedDate",getMonthParamStartDate(selectedDate))
    const fetchGrades = async () => {
        const response = await getGradesApi();
        const currentMonthTargetNumber = response.find((item: any) => {
            return (
                item.month == getMonthParamStartDate(selectedDate) &&
                item.year == getYearParam(selectedDate)
            )
        })
        console.log("currentMonthTargetNumber",currentMonthTargetNumber)
        if(currentMonthTargetNumber){
            setTargetNumber(currentMonthTargetNumber.targetNumber||0)
        }else{
            setTargetNumber(0)
        }
    }
    fetchGrades();
}, [selectedDate]); 

  React.useEffect(() => {
    if (reward) {
      setPayrollLoading(true);
      setPayrollError(null);
      axiosClient
        .get(`/payroll?month=${getMonthParam(selectedDate)}`)
        .then(res => setPayroll(res.data.data))
        .catch(err => {
          if (err?.response?.status === 404) {
            setPayroll(null); // No data, not an error
          } else {
            setPayrollError(err); // Real error
          }
        })
        .finally(() => setPayrollLoading(false));
    }
  }, [reward, selectedDate]);
  

  useFocusEffect(
    React.useCallback(() => {
      fetchRecords();
    }, [selectedDate])
  );

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const response = await getFormRecordsApi();
      // Filter records based on selected date
      const filteredRecords = response.data.filter((record: any) => {
        const recordDate = new Date(record.createdAt);
        return (
          recordDate.getMonth() === selectedDate.getMonth() &&
          recordDate.getFullYear() === selectedDate.getFullYear()
        );
      });
      const previousMonthRecords=response.data.filter((record:any)=>{
        const recordDate=new Date(record.createdAt)
        console.log("recordDate",recordDate)
        return(
          recordDate.getMonth()===selectedDate.getMonth()-1 &&
          recordDate.getFullYear()===selectedDate.getFullYear()
        )
      })
      console.log("previousMonthRecords",previousMonthRecords)
      setPreviousMonthRecords(previousMonthRecords.length)
      const filterYearlyRecords = response.data.filter((record: any) => {
        const recordDate = new Date(record.createdAt);
        return(
          recordDate.getFullYear()===selectedDate.getFullYear() &&
          recordDate.getMonth()===selectedDate.getMonth()
        );
      });
      console.log("filteredRecords",filteredRecords)
      setRecords(filteredRecords);
      setYearlyRecords(filterYearlyRecords.length)
    } catch (error) {
      console.error('Error fetching records:', error);
    } finally {
      setLoading(false);
    }
  };

  const getallrecords = async (month:string) => {
    const response = await getallrecordsApi(month)
    setAllAttendance(response.data)
  }

  const refreshAttendance = () => {
    getallrecords(getMonthParam(selectedDate))
  }

  useEffect(() => {
    getallrecords(getMonthParam(selectedDate))
  }, [selectedDate])

  return (
    <SafeAreaView style={styles.container}>
      <Header
        heading="成績"
        rightElement={<RightElement setReward={setReward} />}
      />
      <MonthSelector value={selectedDate} onChange={setSelectedDate} />
      {reward ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: 24,
          }}>
          {payrollLoading ? (
            <Text style={{marginTop: 32}}>Loading...</Text>
          ) : payrollError && payrollError?.response?.status !== 404 ? (
            <Text style={{marginTop: 32, color: 'red'}}>データ取得エラー</Text>
          ) : payroll ? (
            <ScrollView
              contentContainerStyle={{
                alignItems: 'center',
                justifyContent: 'center',
                flexGrow: 1,
              }}>
              <View
                style={{
                  backgroundColor: '#fff',
                  width: '90%',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                  elevation: 2,
                }}>
                <Text
                  style={{fontWeight: 'bold', fontSize: 16, marginBottom: 8}}>
                  キャストSB
                </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: '#eee',
                    borderRadius: 8,
                    overflow: 'hidden',
                  }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#f7f7f7',
                      padding: 8,
                    }}>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      店舗
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      源氏
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      内容
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      金額（SBパック）
                    </Text>
                  </View>
                  {payroll.castSB &&
                    payroll.castSB.map((item: any, idx: number) => (
                      <View
                        key={idx}
                        style={{flexDirection: 'row', padding: 8}}>
                        <Text style={{flex: 1, fontSize: 10}}>
                          {item.store}
                        </Text>
                        <Text style={{flex: 1, fontSize: 10}}>
                          {item.consultant}
                        </Text>
                        <Text style={{flex: 1, fontSize: 10}}>
                          {item.content}
                        </Text>
                        <Text style={{flex: 1, fontSize: 10}}>
                          {item.amount.toLocaleString()}
                        </Text>
                      </View>
                    ))}
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#f7f7f7',
                      padding: 8,
                    }}>
                    <Text style={{flex: 3, fontWeight: 'bold', fontSize: 10}}>
                      合計
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      {payroll.castSBTotal?.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: '#fff',
                  width: '90%',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                  elevation: 2,
                }}>
                <Text
                  style={{fontWeight: 'bold', fontSize: 16, marginBottom: 8}}>
                  特別SB
                </Text>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: '#eee',
                    borderRadius: 8,
                    overflow: 'hidden',
                  }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#f7f7f7',
                      padding: 8,
                    }}>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      名前
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      金額
                    </Text>
                  </View>
                  {payroll.specialSB &&
                    payroll.specialSB.map((item: any, idx: number) => (
                      <View
                        key={idx}
                        style={{flexDirection: 'row', padding: 8}}>
                        <Text style={{flex: 1, fontSize: 10}}>{item.name}</Text>
                        <Text style={{flex: 1, fontSize: 10}}>
                          {item.amount.toLocaleString()}
                        </Text>
                      </View>
                    ))}
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#f7f7f7',
                      padding: 8,
                    }}>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      合計
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      {payroll.specialSBTotal?.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: '#fff',
                  width: '90%',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                  elevation: 2,
                }}>
                <Text
                  style={{fontWeight: 'bold', fontSize: 16, marginBottom: 8}}>
                  SB集計
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginTop: 8,
                  }}>
                  <View style={{alignItems: 'center', flex: 1}}>
                    <Text style={{fontSize: 10, color: '#888'}}>売上合計</Text>
                    <Text
                      style={{fontWeight: 'bold', fontSize: 15, marginTop: 4}}>
                      {payroll.sbSummary?.totalSales?.toLocaleString()}
                    </Text>
                  </View>
                  <View style={{alignItems: 'center', flex: 1}}>
                    <Text style={{fontSize: 10, color: '#888'}}>売上%</Text>
                    <Text
                      style={{fontWeight: 'bold', fontSize: 15, marginTop: 4}}>
                      {payroll.sbSummary?.salesRate
                        ? `${(payroll.sbSummary.salesRate * 100).toFixed(0)}%`
                        : '-'}
                    </Text>
                  </View>
                  <View
                    style={{
                      alignItems: 'center',
                      flex: 1,
                      backgroundColor: '#E6F7EC',
                      borderRadius: 8,
                      padding: 8,
                    }}>
                    <Text style={{fontSize: 10, color: '#4CAF50'}}>
                      支給総合計
                    </Text>
                    <Text
                      style={{
                        fontWeight: 'bold',
                        fontSize: 15,
                        marginTop: 4,
                        color: '#4CAF50',
                      }}>
                      {payroll.sbSummary?.totalPayout?.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: '#fff',
                  width: '90%',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                  elevation: 2,
                }}>
                <Text
                  style={{fontWeight: 'bold', fontSize: 16, marginBottom: 8}}>
                  フルバック手当
                </Text>
                <Text
                  style={{fontSize: 14, textAlign: 'center', marginBottom: 4}}>
                  {payroll.fullbackAllowance?.period}
                </Text>
                <Text
                  style={{fontSize: 14, textAlign: 'center', marginBottom: 8}}>
                  {payroll.fullbackAllowance?.team}
                </Text>
                <ScrollView
                  horizontal
                  style={{
                    borderWidth: 1,
                    borderColor: '#eee',
                    borderRadius: 8,
                  }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#f7f7f7',
                      padding: 8,
                      minWidth: 400,
                    }}>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      名前
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      売上
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      支給額
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      売上利益
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      支給率
                    </Text>
                    <Text style={{flex: 1, fontWeight: 'bold', fontSize: 10}}>
                      備考
                    </Text>
                  </View>
                  {payroll.fullbackAllowance?.records &&
                    payroll.fullbackAllowance.records.map(
                      (item: any, idx: number) => (
                        <View
                          key={idx}
                          style={{
                            flexDirection: 'row',
                            padding: 8,
                            minWidth: 400,
                          }}>
                          <Text style={{flex: 1, fontSize: 10}}>
                            {item.name}
                          </Text>
                          <Text style={{flex: 1, fontSize: 10}}>
                            {item.sales?.toLocaleString()}
                          </Text>
                          <Text style={{flex: 1, fontSize: 10}}>
                            {item.payout?.toLocaleString()}
                          </Text>
                          <Text style={{flex: 1, fontSize: 10}}>
                            {item.profit?.toLocaleString()}
                          </Text>
                          <Text style={{flex: 1, fontSize: 10}}>
                            {item.payoutRate
                              ? `${(item.payoutRate * 100).toFixed(0)}%`
                              : '-'}
                          </Text>
                          <Text style={{flex: 1, fontSize: 10}}>
                            {item.notes}
                          </Text>
                        </View>
                      ),
                    )}
                </ScrollView>
              </View>

              <View
                style={{
                  backgroundColor: '#fff',
                  width: '90%',
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                  elevation: 2,
                  alignItems: 'center',
                }}>
                <Text
                  style={{fontWeight: 'bold', fontSize: 16, marginBottom: 8}}>
                  総計
                </Text>
                <View
                  style={{
                    backgroundColor: '#E6F7EC',
                    borderRadius: 8,
                    padding: 16,
                    width: '80%',
                    alignItems: 'center',
                  }}>
                  <Text style={{fontSize: 10, color: '#4CAF50'}}>総支給額</Text>
                  <Text
                    style={{
                      fontWeight: 'bold',
                      fontSize: 24,
                      color: '#4CAF50',
                      marginTop: 4,
                    }}>
                    {payroll.total?.totalPayout?.toLocaleString()}
                  </Text>
                </View>
              </View>
            </ScrollView>
          ) : (
            <Text style={{marginTop: 32}}>データがありません</Text>
          )}
        </View>
      ) : (
        <>
          <EditableDate />

          <View
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 24,
            }}>
            <SubSections
              options={options}
              selected={selectedOption}
              setSelected={setSelectedOption}
            />
          </View>

          {selectedOption.id === 0 && <GradesData data={records} targetNumber={targetNumber} yearlyRecord={yearlyRecords} previousMonthRecord={previousMonthRecords} selectedDate={selectedDate} />}

          {selectedOption.id === 1 && (
            <>
              <RequestForm data={records} loading={loading} onDelete={fetchRecords} />

              <AddBulletin
                onPress={() => navigation.navigate('FormCreation')}
                top={140}
              />
            </>
          )}

          {selectedOption.id === 2 && <Attendance allAttendance={allAttendance} selectedDate={selectedDate} onRefresh={refreshAttendance}/>}
        </>
      )}
    </SafeAreaView>
  );
};

export default Grades;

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
});
