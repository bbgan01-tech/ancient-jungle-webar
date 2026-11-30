import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { ChoiceKey } from '../types/game';

const WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
const POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const HOLD_DURATION_MS = 1700;
const MIN_VISIBILITY = 0.55;

type PosePoint = { x: number; y: number; visibility?: number };
type PoseConnection = { start: number; end: number };
type PoseStatus = 'idle' | 'loading' | 'ready' | 'error';

interface PoseControllerOptions {
  enabled: boolean;
  onConfirm: (choice: ChoiceKey) => void;
  onFallback: (message: string) => void;
}

function classifyPose(points: PosePoint[]): ChoiceKey | null {
  // MediaPipe Pose landmark indexes: left/right shoulders 11/12, wrists 15/16.
  const leftShoulder = points[11];
  const rightShoulder = points[12];
  const leftWrist = points[15];
  const rightWrist = points[16];

  if (!leftShoulder || !rightShoulder || !leftWrist || !rightWrist) return null;
  const visible = [leftShoulder, rightShoulder, leftWrist, rightWrist].every(
    (point) => (point.visibility ?? 1) >= MIN_VISIBILITY,
  );
  if (!visible) return null;

  // Raise the anatomical left/right hand above its corresponding shoulder.
  const leftRaised = leftWrist.y < leftShoulder.y - 0.10;
  const rightRaised = rightWrist.y < rightShoulder.y - 0.10;

  // Check the two-hand gesture first so it cannot be mistaken for A or C.
  if (leftRaised && rightRaised) return 'B';
  if (leftRaised && !rightRaised) return 'A';
  if (rightRaised && !leftRaised) return 'C';
  return null;
}

function drawSkeleton(
  canvas: HTMLCanvasElement,
  landmarks: PosePoint[] | undefined,
  connections: PoseConnection[],
) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const width = canvas.width;
  const height = canvas.height;
  context.clearRect(0, 0, width, height);
  if (!landmarks?.length) return;

  context.save();
  context.lineWidth = Math.max(2, width * 0.004);
  context.strokeStyle = 'rgba(148, 239, 185, 0.92)';
  context.fillStyle = 'rgba(255, 224, 143, 0.96)';

  for (const connection of connections) {
    const from = landmarks[connection.start];
    const to = landmarks[connection.end];
    if (!from || !to) continue;
    if ((from.visibility ?? 1) < 0.35 || (to.visibility ?? 1) < 0.35) continue;
    context.beginPath();
    context.moveTo(from.x * width, from.y * height);
    context.lineTo(to.x * width, to.y * height);
    context.stroke();
  }

  landmarks.forEach((point) => {
    if ((point.visibility ?? 1) < 0.45) return;
    context.beginPath();
    context.arc(point.x * width, point.y * height, Math.max(2.5, width * 0.006), 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

export function usePoseController({ enabled, onConfirm, onFallback }: PoseControllerOptions) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbackRef = useRef({ onConfirm, onFallback });
  const [status, setStatus] = useState<PoseStatus>('idle');
  const [statusMessage, setStatusMessage] = useState('ปิดกล้องอยู่');
  const [candidate, setCandidate] = useState<ChoiceKey | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);

  useEffect(() => {
    callbackRef.current = { onConfirm, onFallback };
  }, [onConfirm, onFallback]);

  const stopCamera = useCallback(() => {
    const video = videoRef.current;
    if (video?.srcObject instanceof MediaStream) {
      video.srcObject.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      const context = canvas.getContext('2d');
      context?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      setStatusMessage('ปิดกล้องอยู่');
      setCandidate(null);
      setHoldProgress(0);
      stopCamera();
      return;
    }

    let disposed = false;
    let animationFrame = 0;
    let stream: MediaStream | null = null;
    let landmarker: PoseLandmarker | null = null;
    let lastVideoTime = -1;
    let lastInferenceAt = 0;
    let currentCandidate: ChoiceKey | null = null;
    let candidateSince = 0;
    let lockedUntilNeutral = false;
    let lastConfirmAt = 0;

    const fallback = (message: string) => {
      if (disposed) return;
      setStatus('error');
      setStatusMessage(message);
      stopCamera();
      callbackRef.current.onFallback(message);
    };

    const loop = () => {
      if (disposed) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }
        const now = performance.now();
        // Run inference at up to ~20 FPS to keep the UI responsive on classroom laptops.
        if (now - lastInferenceAt >= 50) {
          lastInferenceAt = now;
          lastVideoTime = video.currentTime;
          try {
            const result = landmarker.detectForVideo(video, now);
            const landmarks = result.landmarks?.[0] as PosePoint[] | undefined;
            const connections = PoseLandmarker.POSE_CONNECTIONS as PoseConnection[];
            drawSkeleton(canvas, landmarks, connections);

            const detected = landmarks ? classifyPose(landmarks) : null;
            if (!detected) {
              if (currentCandidate !== null || lockedUntilNeutral) {
                setStatusMessage('พร้อมแล้ว: ยกมือซ้าย = A · สองมือ = B · มือขวา = C');
              }
              currentCandidate = null;
              lockedUntilNeutral = false;
              setCandidate(null);
              setHoldProgress(0);
            } else if (!lockedUntilNeutral) {
              if (detected !== currentCandidate) {
                currentCandidate = detected;
                candidateSince = now;
              }
              const progress = Math.min(1, (now - candidateSince) / HOLD_DURATION_MS);
              setCandidate(detected);
              setHoldProgress(progress);
              if (progress >= 1 && now - lastConfirmAt > 900) {
                lastConfirmAt = now;
                lockedUntilNeutral = true;
                setStatusMessage(`ยืนยันคำตอบ ${detected} แล้ว`);
                callbackRef.current.onConfirm(detected);
              }
            }
          } catch (error) {
            const detail = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดระหว่างตรวจจับท่าทาง';
            fallback(`ตรวจจับท่าทางไม่สำเร็จ: ${detail}`);
            return;
          }
        }
      }
      animationFrame = requestAnimationFrame(loop);
    };

    const start = async () => {
      setStatus('loading');
      setStatusMessage('กำลังเตรียมกล้องและ AI ตรวจจับท่าทาง…');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('เบราว์เซอร์นี้ไม่รองรับการเปิดกล้อง');
        }
        if (!window.isSecureContext && location.hostname !== 'localhost') {
          throw new Error('การใช้กล้องต้องเปิดผ่าน HTTPS หรือ localhost');
        }

        // Ask for camera permission only after the player chooses Camera mode.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (disposed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) throw new Error('ไม่พบพื้นที่แสดงผลกล้อง');
        video.srcObject = stream;
        await video.play();

        const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
        try {
          landmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.55,
            minPosePresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        } catch {
          // Some classroom PCs do not expose a supported GPU backend; retry on CPU.
          landmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'CPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.55,
            minPosePresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        }

        if (disposed) {
          landmarker.close();
          return;
        }
        setStatus('ready');
        setStatusMessage('พร้อมแล้ว: ยกมือซ้าย = A · สองมือ = B · มือขวา = C');
        animationFrame = requestAnimationFrame(loop);
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'ไม่สามารถเริ่มกล้องได้';
        fallback(`${detail} — เปลี่ยนเป็นโหมดเมาส์แล้ว`);
      }
    };

    void start();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      landmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
      const video = videoRef.current;
      if (video) video.srcObject = null;
    };
  }, [enabled, stopCamera]);

  return { videoRef, canvasRef, status, statusMessage, candidate, holdProgress };
}
