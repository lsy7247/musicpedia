import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';

function Star({ fill, size }: { fill: number; size: number }) {
  // fill: 0, 0.5, 1
  return (
    <View style={{ width: size, height: size }}>
      <Text style={[styles.glyph, { fontSize: size, lineHeight: size, color: '#e3e3e3' }]}>★</Text>
      <View style={[StyleSheet.absoluteFill, { width: size * fill, overflow: 'hidden' }]}>
        <Text style={[styles.glyph, { fontSize: size, lineHeight: size, color: C.star, width: size }]}>★</Text>
      </View>
    </View>
  );
}

/** 읽기 전용 별점 */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={value >= i ? 1 : value >= i - 0.5 ? 0.5 : 0} />
      ))}
    </View>
  );
}

/** 0.5 단위 입력: 별의 왼쪽 절반을 누르면 .5, 오른쪽 절반을 누르면 정수 */
export function StarInput({ value, onChange, size = 44 }: { value: number; onChange: (v: number) => void; size?: number }) {
  return (
    <View style={styles.row}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ width: size, height: size, marginHorizontal: 2 }}>
          <Star size={size} fill={value >= i ? 1 : value >= i - 0.5 ? 0.5 : 0} />
          <View style={[StyleSheet.absoluteFill, styles.row]}>
            <Pressable accessibilityLabel={`${i - 0.5}점`} style={{ flex: 1 }}
              onPress={() => onChange(value === i - 0.5 ? 0 : i - 0.5)} />
            <Pressable accessibilityLabel={`${i}점`} style={{ flex: 1 }}
              onPress={() => onChange(value === i ? 0 : i)} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  glyph: { textAlign: 'center', includeFontPadding: false },
});
