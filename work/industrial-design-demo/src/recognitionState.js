// 瓶型识别的最新结果：机械臂面板写入，瓶型相机卡片读取。
let current = null;
const listeners = new Set();

export function getRecognition() {
  return current;
}

export function setRecognition(next) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function subscribeRecognition(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
