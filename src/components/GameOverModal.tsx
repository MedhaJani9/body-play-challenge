import { useState } from "react";
import { motion } from "framer-motion";

interface GameOverModalProps {
  score: number;
  level: number;
  onRestart: () => void;
  onSave: (name: string) => void;
  onBack: () => void;
}

export default function GameOverModal({ score, level, onRestart, onSave, onBack }: GameOverModalProps) {
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (name.trim()) {
      onSave(name.trim());
      setSaved(true);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-card border-2 border-destructive rounded-lg p-8 max-w-md w-full mx-4 text-center"
        style={{ boxShadow: "0 0 30px hsl(0 80% 55% / 0.4)" }}
      >
        <h2 className="font-arcade text-2xl text-destructive mb-4">GAME OVER</h2>
        <div className="flex justify-center gap-8 mb-6">
          <div>
            <p className="text-xs font-arcade text-muted-foreground mb-1">SCORE</p>
            <p className="text-xl font-arcade text-primary text-glow-cyan">{score.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs font-arcade text-muted-foreground mb-1">LEVEL</p>
            <p className="text-xl font-arcade text-neon-magenta text-glow-magenta">{level}</p>
          </div>
        </div>

        {!saved ? (
          <div className="mb-6">
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={12}
              className="w-full bg-muted border border-border rounded-md px-4 py-2 text-foreground font-display text-center focus:outline-none focus:border-primary"
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
            />
            <button
              onClick={handleSave}
              disabled={!name.trim()}
              className="mt-3 w-full py-2 rounded-md bg-primary text-primary-foreground font-arcade text-xs hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              SAVE SCORE
            </button>
          </div>
        ) : (
          <p className="text-accent font-arcade text-xs mb-6">✓ SCORE SAVED!</p>
        )}

        <div className="flex gap-3">
          <button
            onClick={onRestart}
            className="flex-1 py-3 rounded-md bg-accent text-accent-foreground font-arcade text-xs hover:opacity-90 transition-opacity"
          >
            PLAY AGAIN
          </button>
          <button
            onClick={onBack}
            className="flex-1 py-3 rounded-md bg-muted text-muted-foreground font-arcade text-xs hover:text-foreground transition-colors"
          >
            HOME
          </button>
        </div>
      </motion.div>
    </div>
  );
}
