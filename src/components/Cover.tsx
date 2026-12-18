import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { MusicItem } from '../types';

export function Cover({ item, size }: { item: MusicItem; size: number }) {
  const radius = item.kind === 'track' ? size / 2 : 6; // 곡은 동그란 LP 모양, 앨범은 사각형
  const [broken, setBroken] = useState(false); // 표지가 없으면(404) 색 그라데이션으로 대체
  if (item.coverUrl && !broken) {
    return <Image source={{ uri: item.coverUrl }} onError={() => setBroken(true)}
      style={{ width: size, height: size, borderRadius: radius, backgroundColor: item.palette[0] }} />;
  }
  return (
    <LinearGradient colors={item.palette} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[styles.box, { width: size, height: size, borderRadius: radius }]}>
      {item.kind === 'track' && <View style={[styles.hole, { width: size * 0.18, height: size * 0.18, borderRadius: size }]} />}
      {item.kind === 'album' && size >= 80 && (
        <Text numberOfLines={2} style={[styles.title, { fontSize: Math.max(10, size / 9) }]}>{item.title}</Text>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  box: { justifyContent: 'flex-end', alignItems: 'center', overflow: 'hidden', padding: 8 },
  title: { color: 'rgba(255,255,255,0.92)', fontWeight: '800', textAlign: 'center', alignSelf: 'stretch' },
  hole: { position: 'absolute', top: '41%', left: '41%', backgroundColor: 'rgba(255,255,255,0.85)' },
});
