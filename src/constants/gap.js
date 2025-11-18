import {Dimensions, StyleSheet, Text, View} from 'react-native';
import React from 'react';

const Gap = ({height}) => {
  return (
    <View
      style={{
        height: height,
      }}
    />
  );
};

export default Gap;
const styles = StyleSheet.create({});

export const FULL_HEIGHT = Dimensions.get('window').height;
export const FULL_WIDTH = Dimensions.get('window').width;
