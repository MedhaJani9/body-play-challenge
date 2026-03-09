/* eslint-disable @typescript-eslint/no-explicit-any */

let poseLandmarker: any = null;
let lastVideoTime = -1;
let visionModule: any = null;

export type PoseMovement = "idle" | "jump" | "left" | "right" | "punch" | "duck";

export interface PoseResult {
  movement: PoseMovement;
  confidence: number;
  landmarks: any[] | null;
}

async function loadVisionModule(): Promise<any> {
  if (visionModule) return visionModule;

  // Dynamically load mediapipe tasks-vision from CDN
  const script = document.createElement("script");
  script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs";
  script.type = "module";

  // Use dynamic import instead of script tag
  const module = await import(
    /* @vite-ignore */
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs"
  );
  visionModule = module;
  return module;
}

export async function initPoseDetection(): Promise<any> {
  const vision = await loadVisionModule();
  const filesetResolver = await vision.FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm"
  );
  poseLandmarker = await vision.PoseLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numPoses: 1,
  });
  return poseLandmarker;
}

export function detectPose(video: HTMLVideoElement, timestamp: number): PoseResult {
  if (!poseLandmarker || video.currentTime === lastVideoTime) {
    return { movement: "idle", confidence: 0, landmarks: null };
  }
  lastVideoTime = video.currentTime;

  const result = poseLandmarker.detectForVideo(video, timestamp);
  if (!result.landmarks || result.landmarks.length === 0) {
    return { movement: "idle", confidence: 0, landmarks: null };
  }

  const lm = result.landmarks[0];
  return analyzeMovement(lm);
}

function analyzeMovement(landmarks: any[]): PoseResult {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftWrist = landmarks[15];
  const rightWrist = landmarks[16];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];
  const leftKnee = landmarks[25];
  const rightKnee = landmarks[26];

  const shoulderMidX = (leftShoulder.x + rightShoulder.x) / 2;
  const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
  const hipMidX = (leftHip.x + rightHip.x) / 2;
  const hipMidY = (leftHip.y + rightHip.y) / 2;

  // Duck/squat detection
  const torsoHeight = hipMidY - shoulderMidY;
  if (torsoHeight < 0.12) {
    return { movement: "jump", confidence: 0.9, landmarks };
  }

  // Lean detection
  const leanAmount = shoulderMidX - hipMidX;
  if (leanAmount > 0.06) {
    return { movement: "left", confidence: Math.min(Math.abs(leanAmount) * 5, 1), landmarks };
  }
  if (leanAmount < -0.06) {
    return { movement: "right", confidence: Math.min(Math.abs(leanAmount) * 5, 1), landmarks };
  }

  // Punch detection
  const leftPunch = leftShoulder.y - leftWrist.y;
  const rightPunch = rightShoulder.y - rightWrist.y;
  if (leftPunch > 0.15 || rightPunch > 0.15) {
    return { movement: "punch", confidence: 0.85, landmarks };
  }

  return { movement: "idle", confidence: 1, landmarks };
}

export function drawPoseSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: any[],
  width: number,
  height: number
) {
  const connections = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24], [23, 25], [24, 26],
    [25, 27], [26, 28],
  ];

  ctx.strokeStyle = "hsl(180, 100%, 50%)";
  ctx.lineWidth = 3;
  ctx.shadowColor = "hsl(180, 100%, 50%)";
  ctx.shadowBlur = 10;

  for (const [a, b] of connections) {
    if (landmarks[a] && landmarks[b]) {
      ctx.beginPath();
      ctx.moveTo(landmarks[a].x * width, landmarks[a].y * height);
      ctx.lineTo(landmarks[b].x * width, landmarks[b].y * height);
      ctx.stroke();
    }
  }

  ctx.fillStyle = "hsl(320, 100%, 60%)";
  ctx.shadowColor = "hsl(320, 100%, 60%)";
  for (const lm of landmarks) {
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}
