import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { PlaceId, guessPlace } from "./places";

export type Filter = "all" | "active" | "done";

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  place: PlaceId;
  createdAt: number;
}

interface TodoState {
  todos: Todo[];
  filter: Filter;
  addTodo: (text: string, place?: PlaceId) => PlaceId | null;
  toggleTodo: (id: string) => void;
  removeTodo: (id: string) => void;
  editTodo: (id: string, text: string) => void;
  moveTodo: (id: string, place: PlaceId) => void;
  clearDone: () => void;
  setFilter: (filter: Filter) => void;
}

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const useTodoStore = create<TodoState>()(
  persist(
    (set) => ({
      todos: [],
      filter: "all",
      addTodo: (text, place) => {
        const value = text.trim();
        if (!value) return null;
        const target = place ?? guessPlace(value);
        set((s) => ({
          todos: [
            {
              id: makeId(),
              text: value,
              done: false,
              place: target,
              createdAt: Date.now(),
            },
            ...s.todos,
          ],
        }));
        return target;
      },
      toggleTodo: (id) =>
        set((s) => ({
          todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
        })),
      removeTodo: (id) =>
        set((s) => ({ todos: s.todos.filter((t) => t.id !== id) })),
      editTodo: (id, text) => {
        const value = text.trim();
        set((s) => ({
          todos: value
            ? s.todos.map((t) => (t.id === id ? { ...t, text: value } : t))
            : s.todos.filter((t) => t.id !== id),
        }));
      },
      moveTodo: (id, place) =>
        set((s) => ({
          todos: s.todos.map((t) => (t.id === id ? { ...t, place } : t)),
        })),
      clearDone: () => set((s) => ({ todos: s.todos.filter((t) => !t.done) })),
      setFilter: (filter) => set({ filter }),
    }),
    {
      name: "todo-list-v1",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // Hydrate manually on the client to avoid SSR/CSR mismatch
      skipHydration: true,
      partialize: (s) => ({ todos: s.todos, filter: s.filter }),
      // v1 -> v2: у старых задач появилось поле «место»
      migrate: (persisted) => {
        const state = persisted as { todos?: Todo[]; filter?: Filter } | undefined;
        return {
          filter: state?.filter ?? "all",
          todos: (state?.todos ?? []).map((t) => ({
            ...t,
            place: t.place ?? guessPlace(t.text),
          })),
        } as TodoState;
      },
    }
  )
);
