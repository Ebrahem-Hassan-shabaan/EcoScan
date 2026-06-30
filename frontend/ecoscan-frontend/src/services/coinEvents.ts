type Listener = () => void;

const listeners = new Set<Listener>();

export function onCoinsChanged(fn: Listener) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function emitCoinsChanged() {
  listeners.forEach((fn) => fn());
}
