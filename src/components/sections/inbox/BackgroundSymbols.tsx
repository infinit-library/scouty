import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { useSelector } from 'react-redux';

const { width, height } = Dimensions.get('window');

interface Props {
  symbol?: string;
}

const DEFAULT_SYMBOL = '♠♣♥♦★☆■□';
const SYMBOL_SIZE = 16;
const SYMBOL_GAP = 10; // Increased gap to reduce number of symbols
const OPACITY = 0.10;

const BackgroundSymbols: React.FC<Props> = ({ symbol }) => {
  const user = useSelector((state: any) => state.user.user);
  const displaySymbol = symbol || (user?.symbols && user?.symbols.length > 0 ? user?.symbols : DEFAULT_SYMBOL);

  // Calculate grid dimensions with larger gaps
  const cols = Math.ceil(width / SYMBOL_GAP);
  const rows = Math.ceil(height / SYMBOL_GAP);

  // Use useMemo to prevent unnecessary recalculations
  const grid = useMemo(() => {
    const gridItems = [];
    for (let y = 0; y < rows; y++) {
      const row = [];
      for (let x = 0; x < cols; x++) {
        row.push(
          <Text
            key={`${x}-${y}`}
            style={{
              fontSize: SYMBOL_SIZE,
              opacity: OPACITY,
              color: '#bbb',
              marginRight: SYMBOL_GAP / 2,
              marginBottom: 0,
            }}
          >
            {displaySymbol[(x + y) % displaySymbol.length]}
          </Text>
        );
      }
      gridItems.push(
        <View
          key={y}
          style={{
            flexDirection: 'row',
            marginLeft: y % 2 === 0 ? 0 : SYMBOL_GAP / 2,
          }}
        >
          {row}
        </View>
      );
    }
    return gridItems;
  }, [cols, rows, displaySymbol]);

  return (
    <View style={styles.background} pointerEvents="none">
      {grid}
    </View>
  );
};

export default React.memo(BackgroundSymbols);

const styles = StyleSheet.create({
  background: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
    zIndex: 0,
    justifyContent: 'center',
    alignItems: 'flex-start',
    pointerEvents: 'none',
  },
});
