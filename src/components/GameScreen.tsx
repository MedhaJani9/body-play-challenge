import { useRef, useEffect, useState, useCallback } from "react";
import { initPoseDetection, detectPose, drawPoseSkeleton, PoseResult, PoseMovement } from "@/lib/poseDetection";
import { GameState, createGameState, updateGame, renderGame, CANVAS_W, CANVAS_H } from "@/lib/gameEngine";
import { addScore, getHighScore } from "@/lib/leaderboard";
import { motion } from "framer-motion";
import { Keyboard } from "lucide-react";
import GameHUD from "./GameHUD";
import GameOverModal from "./GameOverModal";

interface GameScreenProps {
  onBack: () => void;
  controlMode: "pose" | "keyboard";
}

export default function GameScreen({ onBack, controlMode }: GameScreenProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const poseCanvasRef = useRef<HTMLCanvasElement>(null);
  const gameCanvasRef = useRef<HTMLCanvasElement>(null);
  const gameStateRef = useRef<GameState>(createGameState());
  const animFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const keysRef = useRef<Set<string>>(new Set());
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [movement, setMovement] = useState<string>("idle");
  const [gameOver, setGameOver] = useState(false);
  const [cameraReady, setCameraReady] = useState(controlMode === "keyboard");
  const [poseReady, setPoseReady] = useState(controlMode === "keyboard");
  const [finalScore, setFinalScore] = useState(0);
  const [finalLevel, setFinalLevel] = useState(1);

  // Keyboard listeners
  useEffect(() => {
    if (controlMode !== "keyboard") return;
    const onDown = (e: KeyboardEvent) => keysRef.current.add(e.key.toLowerCase());
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [controlMode]);

  const getKeyboardMovement = useCallback((): PoseMovement => {
    const keys = keysRef.current;
    if (keys.has("w") || keys.has("arrowup") || keys.has(" ")) return "jump";
    if (keys.has("a") || keys.has("arrowleft")) return "left";
    if (keys.has("d") || keys.has("arrowright")) return "right";
    if (keys.has("f") || keys.has("enter") || keys.has("shift")) return "punch";
    return "idle";
  }, []);

  const startCamera = useCallback(async () => {
    if (controlMode === "keyboard") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch (err) {
      console.error("Camera access denied:", err);
    }
  }, [controlMode]);

  const initPose = useCallback(async () => {
    if (controlMode === "keyboard") return;
    try {
      await initPoseDetection();
      setPoseReady(true);
    } catch (err) {
      console.error("Pose detection init failed:", err);
    }
  }, [controlMode]);

  useEffect(() => {
    startCamera();
    initPose();
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      }
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [startCamera, initPose]);

  useEffect(() => {
    if (!cameraReady || !poseReady) return;

    const loop = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;

      let currentMovement: PoseMovement = "idle";

      if (controlMode === "keyboard") {
        currentMovement = getKeyboardMovement();
      } else {
        let poseResult: PoseResult = { movement: "idle", confidence: 0, landmarks: null };
        if (videoRef.current) {
          poseResult = detectPose(videoRef.current, timestamp);
        }
        currentMovement = poseResult.movement;

        if (poseCanvasRef.current && poseResult.landmarks) {
          const ctx = poseCanvasRef.current.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, 320, 240);
            drawPoseSkeleton(ctx, poseResult.landmarks, 320, 240);
          }
        }
      }

      const state = gameStateRef.current;
      if (!state.gameOver) {
        gameStateRef.current = updateGame(state, currentMovement, dt);
        setScore(Math.floor(gameStateRef.current.score));
        setLevel(gameStateRef.current.level);
        setMovement(currentMovement);
      }

      if (gameStateRef.current.gameOver && !gameOver) {
        setGameOver(true);
        setFinalScore(Math.floor(gameStateRef.current.score));
        setFinalLevel(gameStateRef.current.level);
      }

      if (gameCanvasRef.current) {
        const ctx = gameCanvasRef.current.getContext("2d");
        if (ctx) {
          renderGame(ctx, gameStateRef.current);
        }
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [cameraReady, poseReady, gameOver, controlMode, getKeyboardMovement]);

  const handleRestart = () => {
    gameStateRef.current = createGameState();
    lastTimeRef.current = 0;
    setGameOver(false);
    setScore(0);
    setLevel(1);
  };

  const handleSaveScore = (name: string) => {
    addScore(name, finalScore, finalLevel);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <GameHUD score={score} level={level} movement={movement} highScore={getHighScore()} onBack={onBack} />

      <div className="flex-1 flex items-center justify-center gap-6 p-4">
        {controlMode === "pose" ? (
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative rounded-lg overflow-hidden border-2 border-primary box-glow-cyan"
          >
            <video
              ref={videoRef}
              width={320}
              height={240}
              muted
              playsInline
              className="block transform scale-x-[-1]"
            />
            <canvas
              ref={poseCanvasRef}
              width={320}
              height={240}
              className="absolute inset-0 transform scale-x-[-1]"
            />
            {!cameraReady && (
              <div className="absolute inset-0 bg-card flex items-center justify-center">
                <p className="font-arcade text-xs text-primary animate-pulse-glow">LOADING CAM...</p>
              </div>
            )}
            <div className="absolute bottom-2 left-2 bg-background/80 px-2 py-1 rounded text-xs font-display text-primary uppercase">
              {movement}
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-[320px] h-[240px] rounded-lg border-2 border-primary box-glow-cyan bg-card flex flex-col items-center justify-center gap-3 p-4"
          >
            <Keyboard className="w-8 h-8 text-primary" />
            <p className="font-arcade text-[10px] text-primary">KEYBOARD MODE</p>
            <div className="text-left space-y-1 font-display text-xs text-muted-foreground">
              <p><span className="text-accent font-bold">W/↑/Space</span> — Jump</p>
              <p><span className="text-primary font-bold">A/D or ←/→</span> — Move</p>
              <p><span className="text-secondary font-bold">F/Enter/Shift</span> — Punch</p>
            </div>
            <div className="mt-1 bg-background/80 px-2 py-1 rounded text-xs font-display text-primary uppercase">
              {movement}
            </div>
          </motion.div>
        )}

        {/* Game canvas */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="rounded-lg overflow-hidden border-2 border-neon-magenta box-glow-magenta"
        >
          <canvas ref={gameCanvasRef} width={CANVAS_W} height={CANVAS_H} className="block bg-background" />
        </motion.div>
      </div>

      {controlMode === "pose" && !poseReady && cameraReady && (
        <div className="fixed inset-0 bg-background/90 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="font-arcade text-sm text-primary text-glow-cyan">LOADING POSE AI...</p>
          </div>
        </div>
      )}

      {gameOver && (
        <GameOverModal
          score={finalScore}
          level={finalLevel}
          onRestart={handleRestart}
          onSave={handleSaveScore}
          onBack={onBack}
        />
      )}
    </div>
  );
}
