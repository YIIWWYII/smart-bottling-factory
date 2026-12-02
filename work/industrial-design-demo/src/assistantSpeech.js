import { selectAssistantVoice, speechChunks } from './assistant-voices.js';

const keys = {
  voice: 'hongmou-assistant-speech-voice',
  rate: 'hongmou-assistant-speech-rate',
  volume: 'hongmou-assistant-speech-volume',
};
const readSetting = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const isChineseVoice = (voice) => /zh|cmn|chinese|中文|普通话/i.test(`${voice.lang} ${voice.name}`);
const voiceRank = (voice) => {
  const name = voice.name || '';
  if (/natural|neural|online|xiaoxiao|xiaoyi|yunxi|yunjian|晓晓|晓伊|云希|云健/i.test(name)) return 0;
  if (/huihui|yaoyao|kangkang|tingting|慧慧|瑶瑶|康康|婷婷/i.test(name)) return 1;
  return 2;
};
export { isChineseVoice };
export function availableSpeechVoices(synth) {
  let voices;
  try { voices = Array.from(synth?.getVoices() ?? []); } catch { voices = []; }
  const chinese = voices.filter(isChineseVoice);
  return chinese.length ? chinese.sort((a, b) => voiceRank(a) - voiceRank(b)) : voices;
}

// Both the assistant and the station use the same browser queue.
const cancelDelay = 350;
const startTimeout = 5000;
let currentSpeech;
let lastCancel = -Infinity;

export function speakWithAssistantVoice(text, {
  delay = 0, preferredVoice = readSetting(keys.voice), rate = Number(readSetting(keys.rate) ?? 1.1),
  volume = Number(readSetting(keys.volume) ?? 1), onEnd, onError, onStop,
} = {}) {
  const synth = window.speechSynthesis;
  const chunks = speechChunks(text);
  if (!synth || !window.SpeechSynthesisUtterance || !chunks.length) return null;
  currentSpeech?.stop();

  let timer, watchdog, utterance, voice, paused = false, started = false, retried = false;
  let index = 0;
  const ownsQueue = () => currentSpeech === job;
  const clearTimers = () => {
    window.clearTimeout(timer);
    window.clearTimeout(watchdog);
  };
  const cancelUtterance = () => {
    if (!utterance) return;
    utterance = null;
    lastCancel = Date.now();
    try { synth.cancel(); } catch {}
  };
  const finish = (callback) => {
    clearTimers();
    currentSpeech = null;
    utterance = null;
    callback?.();
  };
  const fail = (reason) => finish(() => onError?.(reason));
  const schedule = (wait = 0) => {
    const remaining = Math.max(wait, cancelDelay - (Date.now() - lastCancel));
    if (remaining > 0) timer = window.setTimeout(play, remaining);
    else play();
  };
  const retry = (reason) => {
    if (reason === 'not-allowed' || retried || started) return false;
    const fallback = availableSpeechVoices(synth).find((item) => item.localService && isChineseVoice(item) && item !== voice && (item.voiceURI || item.name) !== (voice?.voiceURI || voice?.name));
    if (!fallback) return false;
    retried = true;
    voice = fallback;
    schedule();
    return true;
  };
  const watchStart = () => {
    watchdog = window.setTimeout(() => {
      if (!ownsQueue() || started || paused) return;
      cancelUtterance();
      if (!retry('start-timeout')) fail('start-timeout');
    }, startTimeout);
  };
  function play() {
    if (!ownsQueue() || paused) return;
    if (!retried) voice = selectAssistantVoice(availableSpeechVoices(synth), preferredVoice);
    started = false;
    const line = new window.SpeechSynthesisUtterance(chunks[index]);
    utterance = line;
    if (voice) line.voice = voice;
    line.lang = voice?.lang || 'zh-CN';
    line.rate = Number.isFinite(rate) ? Math.min(1.8, Math.max(.6, rate)) : 1.1;
    line.volume = Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 1;
    line.pitch = 1.08;
    const isCurrentLine = () => ownsQueue() && utterance === line;
    line.onstart = () => {
      if (!isCurrentLine()) return;
      started = true;
      window.clearTimeout(watchdog);
    };
    line.onend = () => {
      if (!isCurrentLine()) return;
      window.clearTimeout(watchdog);
      utterance = null;
      if (++index < chunks.length) schedule();
      else finish(onEnd);
    };
    const onPlaybackError = (reason) => {
      if (!isCurrentLine()) return;
      window.clearTimeout(watchdog);
      utterance = null;
      if (!retry(reason)) fail(reason);
    };
    line.onerror = (event) => onPlaybackError(event.error);
    try {
      if (synth.paused) synth.resume();
      watchStart();
      synth.speak(line);
    } catch { onPlaybackError('synthesis-failed'); }
  }
  const job = {
    stop() {
      if (!ownsQueue()) return;
      clearTimers();
      currentSpeech = null;
      cancelUtterance();
      onStop?.();
    },
    pause() {
      if (!ownsQueue() || paused) return;
      paused = true;
      clearTimers();
      if (utterance) synth.pause();
    },
    resume() {
      if (!ownsQueue() || !paused) return;
      paused = false;
      if (!utterance) schedule();
      else {
        if (!started) watchStart();
        synth.resume();
      }
    },
  };
  currentSpeech = job;
  schedule(delay);
  return job;
}

export function speechErrorMessage(reason) {
  if (reason === 'not-allowed') return '浏览器拦截了自动播报，请点击播报按钮重试。';
  if (reason === 'network') return '在线音色暂时不可用，可在播报设置里换一个音色。';
  if (reason === 'start-timeout') return '语音未能启动，请点击重试或换一个音色。';
  return '当前设备没能播放这段语音，请换一个音色再试。';
}
