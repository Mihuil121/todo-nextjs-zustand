"use client";

import { DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Filter, Todo, useTodoStore } from "@/store/todoStore";
import { PLACES, PLACE_BY_ID, Place, PlaceId, guessPlace } from "@/store/places";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Все" },
  { key: "active", label: "Активные" },
  { key: "done", label: "Готово" },
];

/* ---------- одна задача ---------- */
function TodoRow({ todo }: { todo: Todo }) {
  const toggleTodo = useTodoStore((s) => s.toggleTodo);
  const removeTodo = useTodoStore((s) => s.removeTodo);
  const editTodo = useTodoStore((s) => s.editTodo);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.text);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const save = () => {
    editTodo(todo.id, draft);
    setEditing(false);
  };

  const onDragStart = (e: DragEvent<HTMLLIElement>) => {
    e.dataTransfer.setData("text/plain", todo.id);
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <li
      className={`row ${todo.done ? "row--done" : ""}`}
      draggable={!editing}
      onDragStart={onDragStart}
    >
      <label className="tick">
        <input
          type="checkbox"
          checked={todo.done}
          onChange={() => toggleTodo(todo.id)}
          aria-label={`Отметить «${todo.text}» выполненной`}
        />
        <span className="tick__box" />
      </label>

      {editing ? (
        <input
          ref={inputRef}
          className="row__edit"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") {
              setDraft(todo.text);
              setEditing(false);
            }
          }}
        />
      ) : (
        <span
          className="row__text"
          title="Двойной клик — изменить, перетащи — на другую карточку"
          onDoubleClick={() => {
            setDraft(todo.text);
            setEditing(true);
          }}
        >
          {todo.text}
        </span>
      )}

      <button
        className="row__x"
        onClick={() => removeTodo(todo.id)}
        aria-label={`Удалить «${todo.text}»`}
      >
        ×
      </button>
    </li>
  );
}

/* ---------- карточка «места» ---------- */
function PlaceCard({
  place,
  todos,
  tilt,
  flash,
}: {
  place: Place;
  todos: Todo[];
  tilt: number;
  flash: boolean;
}) {
  const moveTodo = useTodoStore((s) => s.moveTodo);
  const [over, setOver] = useState(false);
  const left = todos.filter((t) => !t.done).length;

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const id = e.dataTransfer.getData("text/plain");
    if (id) moveTodo(id, place.id);
  };

  return (
    <article
      className={`place sticker ${over ? "is-over" : ""} ${flash ? "is-flash" : ""}`}
      style={{ ["--c" as string]: place.color, ["--tilt" as string]: `${tilt}deg` }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      data-place={place.id}
    >
      <header className="place__head">
        <div>
          <h2>{place.title}</h2>
          <p>{place.hint}</p>
        </div>
        {left > 0 && <span className="place__badge">{left}</span>}
      </header>
      <ul className="place__list">
        {todos.length === 0 ? (
          <li className="place__empty">перетащи задачу сюда</li>
        ) : (
          todos.map((t) => <TodoRow key={t.id} todo={t} />)
        )}
      </ul>
    </article>
  );
}

/* ---------- приложение ---------- */
export default function TodoApp() {
  const [hydrated, setHydrated] = useState(false);
  const [today, setToday] = useState("");
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<PlaceId | "auto">("auto");
  const [lastPlace, setLastPlace] = useState<PlaceId | null>(null);

  const todos = useTodoStore((s) => s.todos);
  const filter = useTodoStore((s) => s.filter);
  const addTodo = useTodoStore((s) => s.addTodo);
  const setFilter = useTodoStore((s) => s.setFilter);
  const clearDone = useTodoStore((s) => s.clearDone);

  useEffect(() => {
    Promise.resolve(useTodoStore.persist.rehydrate()).then(() =>
      setHydrated(true)
    );
    setToday(
      new Date().toLocaleDateString("ru-RU", {
        weekday: "short",
        day: "numeric",
        month: "long",
      })
    );
  }, []);

  useEffect(() => {
    if (!lastPlace) return;
    const id = setTimeout(() => setLastPlace(null), 1800);
    return () => clearTimeout(id);
  }, [lastPlace]);

  const byPlace = useMemo(() => {
    const visible = todos.filter((t) =>
      filter === "all" ? true : filter === "active" ? !t.done : t.done
    );
    const map = {} as Record<PlaceId, Todo[]>;
    PLACES.forEach((p) => (map[p.id] = []));
    visible.forEach((t) => map[t.place]?.push(t));
    return map;
  }, [todos, filter]);

  const total = todos.length;
  const doneCount = todos.filter((t) => t.done).length;
  const suggestion = text.trim() ? guessPlace(text) : null;
  const target: PlaceId | null =
    chosen !== "auto" ? chosen : suggestion;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const placed = addTodo(text, chosen === "auto" ? undefined : chosen);
    if (placed) {
      setLastPlace(placed);
      setText("");
    }
  };

  const bubble = !hydrated
    ? "…"
    : lastPlace
      ? `готово, это в «${PLACE_BY_ID[lastPlace].title}»`
      : total > 0 && doneCount === total
        ? "всё сделано!"
        : total === 0
          ? "что на сегодня?"
          : `осталось дел: ${total - doneCount}`;

  const heading =
    hydrated && total > 0 && doneCount === total
      ? "Можно выдохнуть"
      : "Куда это отнесём?";

  const left = PLACES.slice(0, 3);
  const right = PLACES.slice(3);
  const tilts = [-1.6, 1.2, -0.8, 1.4, -1.2, 0.9];

  const renderCard = (p: Place) => (
    <PlaceCard
      key={p.id}
      place={p}
      todos={hydrated ? byPlace[p.id] : []}
      tilt={tilts[PLACES.findIndex((x) => x.id === p.id)]}
      flash={lastPlace === p.id}
    />
  );

  return (
    <div className="window">
      <div className="window__bar">
        <span className="dot dot--r" />
        <span className="dot dot--y" />
        <span className="dot dot--g" />
        <span className="window__title">Список задач</span>
      </div>

      <div className="window__body">
        <header className="top">
          <div className="logo">
            список дел <span className="logo__tag">to-do</span>
          </div>
          <div className="top__right">
            <span className="top__date">
              {today}
              {hydrated && total > 0 && (
                <>
                  {" · "}
                  <b>
                    {doneCount}/{total} готово
                  </b>
                </>
              )}
            </span>
            <nav className="pills" aria-label="Фильтр задач">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  className={`pill ${filter === f.key ? "is-active" : ""}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
              <button
                className="pill pill--danger"
                onClick={clearDone}
                disabled={!doneCount}
              >
                Убрать готовые
              </button>
            </nav>
          </div>
        </header>

        <div className="board">
          <div className="col col--side">{left.map(renderCard)}</div>

          <div className="col col--mid">
            <div className="hero">
              <div className="bubble">{bubble}</div>
              <svg className="doodle" viewBox="0 0 120 120" aria-hidden>
                <g className="doodle__sticker">
                  <rect x="22" y="26" width="76" height="80" rx="10" fill="#fff" />
                </g>
                <rect x="28" y="32" width="64" height="68" rx="8" fill="#fbf3e4" stroke="#2b1d1a" strokeWidth="3" />
                <path d="M40 54h40M40 70h40M40 86h24" stroke="#d9c9ab" strokeWidth="3" strokeLinecap="round" />
                <path d="M38 52l5 6 9-11" fill="none" stroke="#d9483b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <g transform="rotate(32 94 38)">
                  <rect x="88" y="6" width="12" height="52" rx="3" fill="#f3b640" stroke="#2b1d1a" strokeWidth="3" />
                  <path d="M88 58h12l-6 12z" fill="#f4d9b0" stroke="#2b1d1a" strokeWidth="3" strokeLinejoin="round" />
                  <rect x="88" y="6" width="12" height="9" rx="3" fill="#d9483b" stroke="#2b1d1a" strokeWidth="3" />
                </g>
              </svg>
              <h1>{heading}</h1>
              <p className="muted">
                Напиши задачу, как говоришь: она сама ляжет на нужную карточку.
                Или перетащи её куда надо.
              </p>
            </div>

            <form className="notebook sticker" onSubmit={onSubmit}>
              <span className="notebook__tab">блокнот</span>
              <div className="notebook__line">
                <input
                  className="notebook__input"
                  placeholder="например: купить молоко"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={200}
                  autoFocus
                  aria-label="Новая задача"
                />
                <button className="add" type="submit" disabled={!text.trim()}>
                  добавить
                </button>
              </div>

              <div className="chips" role="radiogroup" aria-label="Куда положить">
                <button
                  type="button"
                  className={`chip ${chosen === "auto" ? "is-on" : ""}`}
                  onClick={() => setChosen("auto")}
                >
                  ✦ само
                </button>
                {PLACES.map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    className={`chip ${chosen === p.id ? "is-on" : ""}`}
                    style={{ ["--c" as string]: p.color }}
                    onClick={() => setChosen(p.id)}
                  >
                    {p.title}
                  </button>
                ))}
              </div>

              <p className="notebook__hint">
                {target
                  ? `→ ляжет в «${PLACE_BY_ID[target].title}»`
                  : "перетаскивай задачи между карточками · двойной клик — переименовать"}
              </p>
            </form>
          </div>

          <div className="col col--side">{right.map(renderCard)}</div>
        </div>
      </div>
    </div>
  );
}
