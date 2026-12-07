export type PlaceId = "work" | "gym" | "home" | "shop" | "study" | "other";

export interface Place {
  id: PlaceId;
  title: string;
  hint: string;
  color: string;
  keywords: string[];
}

export const PLACES: Place[] = [
  {
    id: "work",
    title: "Работа",
    hint: "стендап в 10:00",
    color: "#35588f",
    keywords: [
      "работ", "отчёт", "отчет", "письм", "почт", "встреч", "созвон", "клиент",
      "счёт", "счет", "презентац", "проект", "код", "дедлайн", "митинг",
      "коммит", "деплой", "ревью", "резюме", "отклик", "тестов",
    ],
  },
  {
    id: "gym",
    title: "Спортзал",
    hint: "без отговорок",
    color: "#d9483b",
    keywords: [
      "спорт", "зал", "трениров", "бег", "пробеж", "ног", "присед", "жим",
      "турник", "йог", "плаван", "растяж", "отжима", "пресс",
    ],
  },
  {
    id: "home",
    title: "Дом",
    hint: "уют и порядок",
    color: "#a0693e",
    keywords: [
      "убрат", "уборк", "помыть", "посуд", "стирк", "приготов", "ужин", "обед",
      "завтрак", "полить", "мусор", "ремонт", "маме", "маму", "папе", "комнат",
    ],
  },
  {
    id: "shop",
    title: "Магазин",
    hint: "список покупок",
    color: "#c85a8c",
    keywords: [
      "купить", "куплю", "магазин", "молок", "хлеб", "продукт", "заказать",
      "аптек", "овощ", "фрукт", "доставк", "яйц", "кофе", "чай",
    ],
  },
  {
    id: "study",
    title: "Учёба",
    hint: "по чуть-чуть каждый день",
    color: "#2f7d5b",
    keywords: [
      "учить", "учёб", "учеб", "выучить", "курс", "лекци", "прочитать", "книг",
      "английск", "экзамен", "реферат", "конспект", "урок", "практик", "документац",
    ],
  },
  {
    id: "other",
    title: "Другое",
    hint: "всё остальное",
    color: "#6f5f9f",
    keywords: [],
  },
];

export const PLACE_BY_ID = Object.fromEntries(
  PLACES.map((p) => [p.id, p])
) as Record<PlaceId, Place>;

/** Подбирает «место» для задачи по ключевым словам; если не нашлось — «Другое». */
export function guessPlace(text: string): PlaceId {
  const t = text.toLowerCase();
  if (!t.trim()) return "other";
  for (const p of PLACES) {
    if (p.keywords.some((k) => t.includes(k))) return p.id;
  }
  return "other";
}
