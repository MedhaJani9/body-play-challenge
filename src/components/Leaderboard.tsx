import { getLeaderboard, LeaderboardEntry } from "@/lib/leaderboard";
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

export default function Leaderboard() {
  const entries = getLeaderboard();

  const medalColors = ["text-neon-yellow", "text-muted-foreground", "text-neon-orange"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="w-full max-w-lg"
    >
      <div className="flex items-center gap-3 mb-4">
        <Trophy className="w-5 h-5 text-neon-yellow" />
        <h2 className="font-arcade text-sm text-neon-yellow">LEADERBOARD</h2>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {entries.length === 0 ? (
          <p className="text-center text-muted-foreground font-display text-sm py-8">
            No scores yet. Be the first!
          </p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-4 py-3 text-[10px] font-arcade text-muted-foreground">#</th>
                <th className="px-4 py-3 text-[10px] font-arcade text-muted-foreground">NAME</th>
                <th className="px-4 py-3 text-[10px] font-arcade text-muted-foreground text-right">SCORE</th>
                <th className="px-4 py-3 text-[10px] font-arcade text-muted-foreground text-right">LVL</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, i) => (
                <motion.tr
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className="border-b border-border/50 last:border-0"
                >
                  <td className={`px-4 py-3 font-arcade text-xs ${medalColors[i] || "text-foreground"}`}>
                    {i + 1}
                  </td>
                  <td className="px-4 py-3 font-display text-sm text-foreground">{entry.name}</td>
                  <td className="px-4 py-3 font-arcade text-xs text-primary text-right">
                    {entry.score.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-arcade text-xs text-neon-magenta text-right">{entry.level}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </motion.div>
  );
}
