// Shu oyda o'tilgan testlar soniga qarab unvon (kuniga 4 ta test): [chegara, belgi, nom]
const LEVELS = [[0, '🌱', 'Yangi boshlovchi'], [5, '🔎', 'Izlanuvchi'], [20, '📚', 'Bilimdon'], [40, '🏅', 'Usta'], [64, '👑', 'Donishmand']]

export function quizLevel(passed) {
  const at = LEVELS.filter(([n]) => passed >= n).length - 1
  const [from, badge, name] = LEVELS[at]
  const goal = LEVELS[at + 1]
  return {
    badge, name,
    percent: goal ? ((passed - from) / (goal[0] - from)) * 100 : 100,
    next: goal ? { badge: goal[1], name: goal[2], left: goal[0] - passed } : null,
  }
}
