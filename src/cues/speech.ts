/** Voice announcements via the Web Speech API (works offline on iPhone with built-in voices). */
let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (voice || !('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  voice = voices.find((v) => v.lang === 'en-GB' && v.localService) ?? voices.find((v) => v.lang.startsWith('en') && v.localService) ?? voices.find((v) => v.lang.startsWith('en')) ?? null;
}

export function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  pickVoice();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-GB';
  u.rate = 1.05;
  speechSynthesis.speak(u);
}

/** Must run inside a tap on iPhone so later announcements are allowed. */
export function unlockSpeech() {
  if (!('speechSynthesis' in window)) return;
  pickVoice();
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
}
