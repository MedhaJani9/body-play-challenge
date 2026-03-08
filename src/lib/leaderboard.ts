export interface LeaderboardEntry {
  name: string;
  score: number;
  level: number;
  date: string;
}

const STORAGE_KEY = "pose-challenge-leaderboard";

export function getLeaderboard(): LeaderboardEntry[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addScore(name: string, score: number, level: number): LeaderboardEntry[] {
  const board = getLeaderboard();
  board.push({ name, score: Math.floor(score), level, date: new Date().toLocaleDateString() });
  board.sort((a, b) => b.score - a.score);
  const top = board.slice(0, 10);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(top));
  return top;
}

export function getHighScore(): number {
  const board = getLeaderboard();
  return board.length > 0 ? board[0].score : 0;
}
