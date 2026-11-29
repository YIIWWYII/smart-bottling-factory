// 当前产线在生产的品类（换品后更新），供 3D 场景读取。
let productId = null;
const listeners = new Set();

export function getLineProduct() {
  return productId;
}

export function setLineProduct(next) {
  productId = next || null;
  listeners.forEach((listener) => listener());
}

export function subscribeLineProduct(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
