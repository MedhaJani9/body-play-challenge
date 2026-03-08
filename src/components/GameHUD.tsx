import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

interface GameHUDProps {
  score: number;
  level: number;
  movement: string;
  highScore: number;
  onBack: () => void;
}

export default function GameHUD({ score, level, movement, highScore, onBack }: GameHUDProps) {
  return (
    <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-card/50 backdrop-blur-sm">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors font-display text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        EXIT
      </button>

      <div className="flex items-center gap-8">
        <div className="text-center">
          <p className="text-[10px] font-arcade text-muted-foreground">SCORE</p>
          <motion.p
            key={score}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className="text-lg font-arcade text-primary text-glow-cyan"
          >
            {score.toLocaleString()}
          </motion.p>
        </div>

        <div className="text-center">
          <p className="text-[10px] font-arcade text-muted-foreground">LEVEL</p>
          <p className="text-lg font-arcade text-neon-magenta text-glow-magenta">{level}</p>
        </div>

        <div className="text-center">
          <p className="text-[10px] font-arcade text-muted-foreground">BEST</p>
          <p className="text-lg font-arcade text-neon-yellow">{highScore.toLocaleString()}</p>
        </div>

        <div className="text-center">
          <p className="text-[10px] font-arcade text-muted-foreground">MOVE</p>
          <p className="text-sm font-display text-accent uppercase font-bold">{movement}</p>
        </div>
      </div>

      <div className="w-16" />
    </div>
  );
}
