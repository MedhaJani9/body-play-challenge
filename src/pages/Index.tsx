import { useState } from "react";
import { motion } from "framer-motion";
import { Zap, MoveHorizontal, ArrowUp, Swords, Keyboard, Camera } from "lucide-react";
import GameScreen from "@/components/GameScreen";
import Leaderboard from "@/components/Leaderboard";
import { Switch } from "@/components/ui/switch";

const poseControls = [
  { icon: ArrowUp, label: "JUMP", desc: "Squat down quickly", color: "text-accent" },
  { icon: MoveHorizontal, label: "MOVE", desc: "Lean left or right", color: "text-primary" },
  { icon: Swords, label: "PUNCH", desc: "Raise your fist up", color: "text-secondary" },
];

const keyboardControls = [
  { icon: ArrowUp, label: "JUMP", desc: "W / ↑ / Space", color: "text-accent" },
  { icon: MoveHorizontal, label: "MOVE", desc: "A/D or ←/→", color: "text-primary" },
  { icon: Swords, label: "PUNCH", desc: "F / Enter / Shift", color: "text-secondary" },
];

export default function Index() {
  const [playing, setPlaying] = useState(false);
  const [useKeyboard, setUseKeyboard] = useState(false);

  if (playing) {
    return <GameScreen onBack={() => setPlaying(false)} controlMode={useKeyboard ? "keyboard" : "pose"} />;
  }

  const controls = useKeyboard ? keyboardControls : poseControls;

  return (
    <div className="min-h-screen bg-background overflow-hidden relative">
      {/* Animated background grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(180 100% 50%) 1px, transparent 1px), linear-gradient(90deg, hsl(180 100% 50%) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
          animation: "grid-scroll 4s linear infinite",
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 py-12">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="font-arcade text-3xl md:text-4xl text-primary text-glow-cyan mb-3 leading-relaxed">
            POSE CONTROL
          </h1>
          <p className="font-arcade text-sm md:text-base text-secondary text-glow-magenta">
            CHALLENGE
          </p>
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="mt-4 font-display text-sm text-muted-foreground"
          >
            Control the game with your body — or your keyboard
          </motion.div>
        </motion.div>

        {/* Control mode toggle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="flex items-center gap-3 mb-8 bg-card border border-border rounded-lg px-5 py-3"
        >
          <Camera className={`w-4 h-4 ${!useKeyboard ? "text-primary" : "text-muted-foreground"}`} />
          <span className={`font-arcade text-[10px] ${!useKeyboard ? "text-primary" : "text-muted-foreground"}`}>WEBCAM</span>
          <Switch checked={useKeyboard} onCheckedChange={setUseKeyboard} />
          <span className={`font-arcade text-[10px] ${useKeyboard ? "text-primary" : "text-muted-foreground"}`}>KEYBOARD</span>
          <Keyboard className={`w-4 h-4 ${useKeyboard ? "text-primary" : "text-muted-foreground"}`} />
        </motion.div>

        {/* Controls info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-6 mb-10 flex-wrap justify-center"
        >
          {controls.map((c, i) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="bg-card border border-border rounded-lg px-5 py-4 text-center min-w-[140px]"
            >
              <c.icon className={`w-6 h-6 mx-auto mb-2 ${c.color}`} />
              <p className="font-arcade text-[10px] text-foreground mb-1">{c.label}</p>
              <p className="font-display text-xs text-muted-foreground">{c.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Start button */}
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setPlaying(true)}
          className="relative group mb-12"
        >
          <div className="absolute inset-0 bg-accent rounded-lg blur-lg opacity-40 group-hover:opacity-60 transition-opacity" />
          <div className="relative bg-accent text-accent-foreground font-arcade text-sm px-10 py-4 rounded-lg flex items-center gap-3">
            <Zap className="w-5 h-5" />
            START GAME
          </div>
        </motion.button>

        {/* Leaderboard */}
        <Leaderboard />
      </div>
    </div>
  );
}
