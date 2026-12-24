// Files added on the Documents page. They live only in this tab's memory: moving
// between Civis pages keeps them, closing or reloading the tab forgets them.
import { useSyncExternalStore } from "react";

let state = { name: "", files: {} }; // files: { [kind id]: [{ id, file, status, text, confidence, error }] }
const listeners = new Set();
const set = (next) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useDocumentFiles = () => useSyncExternalStore(subscribe, () => state);
export const setHolderName = (name) => set({ ...state, name });
export const getHolderName = () => state.name;

const update = (kind, change) => set({ ...state, files: { ...state.files, [kind]: change(state.files[kind] ?? []) } });
export const removeFile = (kind, id) => update(kind, (list) => list.filter((f) => f.id !== id));
export const clearFiles = () => set({ name: "", files: {} });

let nextId = 1;
export async function addFile(kind, file) {
  const id = nextId++;
  update(kind, (list) => [...list, { id, file, status: "reading" }]);
  const finish = (patch) => update(kind, (list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  try {
    const { readDocument } = await import("./readDocument.js");
    const read = await readDocument(file);
    finish({ status: "read", ...read });
    return read;
  } catch (e) {
    finish({ status: "error", error: e.userMessage ?? "We couldn't read this file. Check your connection and try again." });
    return null;
  }
}
