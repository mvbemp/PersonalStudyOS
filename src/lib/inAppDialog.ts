// ILOVA ICHIDAGI OYNA — Telegram Mini App'da window.alert/confirm o'rniga.
// confirmAction() va showError()/showInfo() Telegram ichida shu yerga murojaat qiladi,
// <DialogHost /> (ildiz layout'da) esa oynani chizadi.

import { create } from 'zustand';

export type DialogButton = { text: string; value: boolean; style?: 'cancel' | 'destructive' | 'default' };
export type DialogRequest = { id: number; title: string; message: string; buttons: DialogButton[]; resolve: (v: boolean) => void };

type State = { queue: DialogRequest[] };
export const useDialogStore = create<State>(() => ({ queue: [] }));

let nextId = 1;

export function askInApp(title: string, message: string, buttons: DialogButton[]): Promise<boolean> {
  return new Promise((resolve) => {
    const req: DialogRequest = { id: nextId++, title, message, buttons, resolve };
    useDialogStore.setState((s) => ({ queue: [...s.queue, req] }));
  });
}

export function answerDialog(id: number, value: boolean): void {
  const req = useDialogStore.getState().queue.find((r) => r.id === id);
  useDialogStore.setState((s) => ({ queue: s.queue.filter((r) => r.id !== id) }));
  req?.resolve(value);
}
