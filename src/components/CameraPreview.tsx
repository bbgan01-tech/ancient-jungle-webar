import { Camera, Hand, ScanFace } from 'lucide-react';
import type { RefObject } from 'react';
import type { ChoiceKey } from '../types/game';

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  statusMessage: string;
  loading: boolean;
  candidate: ChoiceKey | null;
  holdProgress: number;
};

export default function CameraPreview({
  videoRef,
  canvasRef,
  statusMessage,
  loading,
  candidate,
  holdProgress,
}: Props) {
  return (
    <aside className="camera-card" aria-label="ตัวอย่างภาพจากกล้องและโครงร่างร่างกาย">
      <div className="camera-title-row">
        <span className="camera-title"><Camera size={14} /> POSE TRACKING</span>
        <span className={`camera-live ${loading ? 'is-loading' : ''}`}>
          <i /> {loading ? 'LOADING' : 'LIVE'}
        </span>
      </div>
      <div className="camera-viewport">
        <video ref={videoRef} autoPlay playsInline muted className="camera-video" />
        <canvas ref={canvasRef} className="camera-skeleton" width={640} height={480} />
        {!candidate && !loading && (
          <div className="camera-guide"><ScanFace size={20} /><span>ยืนให้เห็นช่วงไหล่และแขนทั้งสองข้าง</span></div>
        )}
        {loading && <div className="camera-loading"><span className="mini-spinner" /> กำลังเริ่มกล้อง…</div>}
        <div className="camera-crosshair" />
      </div>
      <div className="camera-instruction">
        <div className="camera-status"><Hand size={13} /> {statusMessage}</div>
        {candidate && (
          <div className="hold-confirm">
            <div className="hold-label"><span>กำลังยืนยัน {candidate}</span><b>{Math.round(holdProgress * 100)}%</b></div>
            <div className="hold-track"><div className="hold-fill" style={{ width: `${holdProgress * 100}%` }} /></div>
          </div>
        )}
      </div>
    </aside>
  );
}
