import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Detail } from './src/screens/Detail';
import { Dig } from './src/screens/Dig';
import { Home } from './src/screens/Home';
import { Login } from './src/screens/Login';
import { Profile } from './src/screens/Profile';
import { Search } from './src/screens/Search';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';

type Tab = 'home' | 'search' | 'dig' | 'me';
type Route = { name: 'item'; id: string } | { name: 'user'; id: string };

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'home', label: '홈', icon: '⌂' },
  { key: 'search', label: '검색·평가', icon: '⌕' },
  { key: 'dig', label: '디깅', icon: '◎' },
  { key: 'me', label: '내 아카이브', icon: '♫' },
];

function Main() {
  const { me, ready } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [stack, setStack] = useState<Route[]>([]);

  if (!ready) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!me) return <Login />;

  const openItem = (id: string) => setStack((s) => [...s, { name: 'item', id }]);
  const openUser = (id: string) => (id === me.id ? (setStack([]), setTab('me')) : setStack((s) => [...s, { name: 'user', id }]));
  const top = stack[stack.length - 1];
  const nav = { openItem, openUser };

  let body: React.ReactNode;
  let title = TABS.find((t) => t.key === tab)!.label;
  if (top?.name === 'item') { body = <Detail key={top.id} itemId={top.id} {...nav} />; title = ''; }
  else if (top?.name === 'user') { body = <Profile key={top.id} userId={top.id} {...nav} />; title = '아카이브'; }
  else if (tab === 'home') { body = <Home {...nav} />; title = '뮤직피디아'; }
  else if (tab === 'search') body = <Search openItem={openItem} />;
  else if (tab === 'dig') body = <Dig openUser={openUser} />;
  else body = <Profile {...nav} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        {top && <Pressable onPress={() => setStack((s) => s.slice(0, -1))} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>}
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      <View style={{ flex: 1 }}>{body}</View>
      <View style={styles.tabbar}>
        {TABS.map((t) => (
          <Pressable key={t.key} style={styles.tab} onPress={() => { setTab(t.key); setStack([]); }}>
            <Text style={[styles.tabIcon, tab === t.key && styles.on]}>{t.icon}</Text>
            <Text style={[styles.tabLabel, tab === t.key && styles.on]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <Main />
        </SafeAreaView>
        <StatusBar style="dark" />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  header: { height: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10, borderBottomWidth: 1, borderColor: C.line },
  headerTitle: { fontSize: 18, fontWeight: '900', color: C.text },
  back: { fontSize: 32, lineHeight: 34, color: C.text },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, paddingVertical: 6, backgroundColor: '#fff' },
  tab: { flex: 1, alignItems: 'center' },
  tabIcon: { fontSize: 20, color: '#b5b5b5' },
  tabLabel: { fontSize: 11, color: '#b5b5b5', marginTop: 1 },
  on: { color: C.text, fontWeight: '700' },
});
