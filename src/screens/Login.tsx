import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { HANDLE_RE } from '../backend';
import { useStore } from '../store';

export function Login() {
  const { signIn, signUp, mode } = useStore();
  const [isNew, setIsNew] = useState(true);
  const [handle, setHandle] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    const h = handle.trim().toLowerCase();
    if (!HANDLE_RE.test(h)) return setErr('아이디는 영문 소문자·숫자·_ 3~20자예요');
    if (pw.length < 6) return setErr('비밀번호는 6자 이상이에요');
    setBusy(true); setErr('');
    try { await (isNew ? signUp(h, pw) : signIn(h, pw)); }
    catch (e: any) { setErr(e?.message ?? '다시 시도해 주세요'); }
    finally { setBusy(false); }
  };

  return (
    <View style={styles.wrap}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Text style={styles.logo}>뮤직피디아</Text>
        <Text style={styles.tag}>듣고, 별점 남기고, 한 줄로 기록하기</Text>
      </View>
      <TextInput value={handle} onChangeText={setHandle} placeholder="아이디" placeholderTextColor="#777"
        autoCapitalize="none" autoCorrect={false} style={styles.input} />
      <TextInput value={pw} onChangeText={setPw} placeholder="비밀번호 (6자 이상)" placeholderTextColor="#777"
        secureTextEntry style={styles.input} onSubmitEditing={submit} />
      {!!err && <Text style={styles.err}>{err}</Text>}
      <Pressable style={styles.btn} onPress={submit} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{isNew ? '가입하고 시작하기' : '로그인'}</Text>}
      </Pressable>
      <Pressable onPress={() => { setIsNew(!isNew); setErr(''); }}>
        <Text style={styles.switch}>{isNew ? '이미 계정이 있어요 → 로그인' : '처음이에요 → 가입하기'}</Text>
      </Pressable>
      {mode === 'local' && <Text style={styles.note}>체험 모드: 계정과 평가가 이 기기에만 저장돼요</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 24, backgroundColor: '#111' },
  logo: { color: '#fff', fontSize: 40, fontWeight: '900', textAlign: 'center' },
  tag: { color: '#bbb', fontSize: 15, textAlign: 'center', marginTop: 10 },
  input: { height: 50, borderRadius: 10, backgroundColor: '#222', color: '#fff', paddingHorizontal: 14, fontSize: 16, marginTop: 10 },
  err: { color: '#ff6b8b', marginTop: 10, fontSize: 13 },
  btn: { height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 14, backgroundColor: '#ff2f6e' },
  btnText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  switch: { color: '#ccc', textAlign: 'center', marginTop: 16, fontSize: 14 },
  note: { color: '#777', fontSize: 12, textAlign: 'center', marginVertical: 16 },
});
