import { selectAssistantVoice } from './assistant-voices.js';

// 和鸿眸助手共用一套音色与参数：同一份浏览器音色排序、同一份设置键、同样的起播延迟。
const VOICE_KEY = 'hongmou-assistant-speech-voice';
const RATE_KEY = 'hongmou-assistant-speech-rate';
const VOLUME_KEY = 'hongmou-assistant-speech-volume';

const readNumber = (key, min, max, fallback) => {
  try {
    const value = Number(localStorage.getItem(key) ?? fallback);
    if (Number.isFinite(value)) return Math.min(max, Math.max(min, value));
  } catch {}
  return fallback;
};

const isChineseVoice = (voice) => /zh|cmn|chinese|中文|普通话/i.test(`${voice.lang} ${voice.name}`);
const voiceRank = (voice) => {
  const name = voice.name || '';
  if (/natural|neural|online|xiaoxiao|xiaoyi|yunxi|yunjian|晓晓|晓伊|云希|云健/i.test(name)) return 0;
  if (/huihui|yaoyao|kangkang|tingting|慧慧|瑶瑶|康康|婷婷/i.test(name)) return 1;
  return 2;
};
const orderedVoices = (synth) => {
  let voices;
  try { voices = Array.from(synth?.getVoices() ?? []); } catch { voices = []; }
  const chinese = voices.filter(isChineseVoice);
  return (chinese.length ? chinese : voices).slice().sort((a, b) => voiceRank(a) - voiceRank(b));
};

export function assistantVoiceLabel() {
  const synth = window.speechSynthesis;
  const preferred = localStorage.getItem(VOICE_KEY) || '';
  const voices = orderedVoices(synth);
  const voice = selectAssistantVoice(voices, preferred);
  return voice?.name || '';
}

let pendingSpeech;
export function speakWithAssistantVoice(text, { delay = 1000, onEnd } = {}) {
  const synth = window.speechSynthesis;
  const content = String(text || '').trim();
  if (!synth || !content) return false;
  const voices = orderedVoices(synth);
  const preferred = localStorage.getItem(VOICE_KEY) || '';
  const voice = selectAssistantVoice(voices, preferred);
  const utterance = new SpeechSynthesisUtterance(content);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang || 'zh-CN';
  utterance.rate = readNumber(RATE_KEY, 0.6, 1.8, 1.1);
  utterance.volume = readNumber(VOLUME_KEY, 0, 1, 1);
  utterance.pitch = 1.08;
  if (onEnd) utterance.onend = onEnd;
  window.clearTimeout(pendingSpeech);
  try { synth.cancel(); } catch {}
  pendingSpeech = window.setTimeout(() => {
    pendingSpeech = undefined;
    try { if (synth.paused) synth.resume(); synth.speak(utterance); } catch {}
  }, delay);
  return true;
}

// 浏览器在首次用户手势前可能丢弃 speak()，用一次静音语句解锁语音引擎。
let primed = false;
export function primeSpeech() {
  if (primed || typeof window === 'undefined') return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  primed = true;
  try {
    const warm = new SpeechSynthesisUtterance(' ');
    warm.volume = 0;
    warm.rate = 2;
    synth.speak(warm);
  } catch {}
}
if (typeof window !== 'undefined') {
  const unlock = () => { primeSpeech(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
}
