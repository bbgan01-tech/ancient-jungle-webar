import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, AudioLines, Camera, Check, CircleHelp,
  Compass, Hand, Leaf, Medal, RotateCcw, ShieldCheck, Sparkles,
  Volume2, VolumeX, X,
} from 'lucide-react';
import questionData from './data/questions.json';
import CameraPreview from './components/CameraPreview';
import JungleScene from './components/JungleScene';
import { useJungleAudio } from './hooks/useJungleAudio';
import { usePoseController } from './hooks/usePoseController';
import { shuffleQuestions } from './lib/game';
import type { AnswerFeedback, ChoiceKey, InputMode, Question } from './types/game';

const QUESTION_BANK = questionData as Question[];
const CHOICE_KEYS: ChoiceKey[] = ['A', 'B', 'C'];

const CHOICE_META: Record<ChoiceKey, { label: string; hint: string; icon: typeof ArrowLeft }> = {
  A: { label: 'ซ้าย', hint: 'ยกมือซ้าย', icon: ArrowLeft },
  B: { label: 'กลาง', hint: 'ยกสองมือ', icon: Hand },
  C: { label: 'ขวา', hint: 'ยกมือขวา', icon: ArrowRight },
};

export default function App() {
  const [deck, setDeck] = useState<Question[]>(() => shuffleQuestions(QUESTION_BANK));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>('mouse');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [cameraNotice, setCameraNotice] = useState('');
  const [reactionKey, setReactionKey] = useState(0);
  const answerLockRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const { playCorrect, playWrong } = useJungleAudio(soundEnabled);

  const currentQuestion = deck[questionIndex];
  const completedCount = finished ? deck.length : feedback ? questionIndex + 1 : questionIndex;
  const progressPercent = (completedCount / deck.length) * 100;

  const handleCameraFallback = useCallback((message: string) => {
    setCameraNotice(message);
    setInputMode('mouse');
  }, []);

  const handleAnswer = useCallback((choice: ChoiceKey) => {
    if (!started || finished || answerLockRef.current || !currentQuestion) return;
    answerLockRef.current = true;

    const correct = choice === currentQuestion.correctAnswer;
    const nextFeedback: AnswerFeedback = {
      selected: choice,
      correct,
      correctAnswer: currentQuestion.correctAnswer,
      explanation: currentQuestion.explanation,
    };
    setFeedback(nextFeedback);
    setReactionKey((key) => key + 1);
    if (correct) {
      setScore((value) => value + 10);
      playCorrect();
    } else {
      playWrong();
    }

    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = window.setTimeout(() => {
      if (questionIndex + 1 >= deck.length) {
        setFinished(true);
      } else {
        setQuestionIndex((value) => value + 1);
        setFeedback(null);
        answerLockRef.current = false;
      }
    }, 1900);
  }, [currentQuestion, deck.length, finished, playCorrect, playWrong, questionIndex, started]);

  const pose = usePoseController({
    enabled: started && inputMode === 'camera' && !finished,
    onConfirm: handleAnswer,
    onFallback: handleCameraFallback,
  });

  const setMode = (mode: InputMode) => {
    setCameraNotice('');
    setInputMode(mode);
  };

  const startGame = () => {
    setStarted(true);
    setFinished(false);
    setFeedback(null);
    setQuestionIndex(0);
    setScore(0);
    answerLockRef.current = false;
    setCameraNotice('');
  };

  const replayGame = () => {
    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    setDeck(shuffleQuestions(QUESTION_BANK));
    setQuestionIndex(0);
    setScore(0);
    setFeedback(null);
    setFinished(false);
    setStarted(true);
    answerLockRef.current = false;
  };

  const toggleSound = () => setSoundEnabled((value) => !value);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !started || finished || feedback) return;
      const keyMap: Record<string, ChoiceKey> = { '1': 'A', '2': 'B', '3': 'C' };
      const choice = keyMap[event.key];
      if (choice) handleAnswer(choice);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, finished, handleAnswer, started]);

  useEffect(() => () => {
    if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
  }, []);

  const scoreLabel = useMemo(() => String(score).padStart(3, '0'), [score]);

  return (
    <main className="game-shell">
      <JungleScene gateOpen={Boolean(feedback?.correct)} reactionKey={reactionKey} wrongPulse={Boolean(feedback && !feedback.correct)} />
      <div className="scene-vignette" />

      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-emblem"><Compass size={22} strokeWidth={1.7} /></div>
          <div>
            <div className="brand-title">ANCIENT JUNGLE <span>ADVENTURE</span></div>
            <div className="brand-subtitle">COMPUTER & MAINTENANCE · FIELD EXPEDITION</div>
          </div>
        </div>

        <div className="hud-cluster">
          <div className="hud-stat">
            <span className="hud-stat-label"><Medal size={13} /> SCORE</span>
            <strong>{scoreLabel}</strong>
          </div>
          <div className="hud-divider" />
          <div className="hud-stat progress-stat">
            <span className="hud-stat-label">PROGRESS</span>
            <strong>{String(completedCount).padStart(2, '0')}<small> / 40</small></strong>
          </div>
          <div className="hud-progress-track"><div className="hud-progress-fill" style={{ width: `${progressPercent}%` }} /></div>
          <button className={`icon-button ${inputMode === 'camera' ? 'active' : ''}`} onClick={() => setMode(inputMode === 'camera' ? 'mouse' : 'camera')} title={inputMode === 'camera' ? 'สลับเป็นเมาส์' : 'เปิดโหมดกล้อง'} aria-label="สลับโหมดกล้อง">
            <Camera size={17} />
          </button>
          <button className="icon-button" onClick={toggleSound} title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'} aria-label="สลับเสียง">
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      <div className="expedition-tag"><span className="tag-dot" /> TEMPLE GATE · ZONE 01</div>

      {cameraNotice && inputMode === 'mouse' && (
        <div className="notice-toast"><ShieldCheck size={16} /> {cameraNotice}</div>
      )}

      {!started && (
        <section className="intro-overlay">
          <div className="intro-card parchment-card">
            <div className="eyebrow"><Sparkles size={14} /> AN ANCIENT KNOWLEDGE TRIAL</div>
            <div className="intro-icon"><Leaf size={34} /></div>
            <h1>เสียงเรียกจาก<br /><span>วิหารแห่งความรู้</span></h1>
            <p className="intro-copy">สำรวจซากวิหารกลางป่าลึก ไขปริศนาคอมพิวเตอร์เพื่อปลดผนึกประตูโบราณ ทุกคำตอบที่ถูกต้องจะปลุกพลังคริสตัลให้ส่องสว่าง</p>
            <div className="intro-facts">
              <div><strong>40</strong><span>คำถามสุ่ม</span></div>
              <div><strong>10</strong><span>คะแนนต่อข้อ</span></div>
              <div><strong>3</strong><span>เส้นทางคำตอบ</span></div>
            </div>
            <div className="intro-mode-row">
              <button className={`mode-choice ${inputMode === 'mouse' ? 'selected' : ''}`} onClick={() => setMode('mouse')}>
                <span className="mode-choice-icon"><ArrowLeft size={17} /></span>
                <span><b>เมาส์ / คีย์บอร์ด</b><small>คลิกป้าย หรือกด 1 · 2 · 3</small></span>
                {inputMode === 'mouse' && <Check size={16} />}
              </button>
              <button className={`mode-choice ${inputMode === 'camera' ? 'selected' : ''}`} onClick={() => setMode('camera')}>
                <span className="mode-choice-icon"><Camera size={17} /></span>
                <span><b>กล้อง / ท่าทาง</b><small>ซ้าย = A · สองมือ = B · ขวา = C</small></span>
                {inputMode === 'camera' && <Check size={16} />}
              </button>
            </div>
            <button className="start-button" onClick={startGame}>เริ่มการผจญภัย <ArrowRight size={18} /></button>
            <div className="privacy-note"><ShieldCheck size={13} /> ภาพจากกล้องประมวลผลบนอุปกรณ์ของคุณ</div>
          </div>
        </section>
      )}

      {started && !finished && currentQuestion && (
        <>
          <section className="question-wrap">
            <div className="question-card parchment-card">
              <div className="question-topline">
                <span className="question-category"><Leaf size={13} /> {currentQuestion.category}</span>
                <span className="question-number">RIDDLE {String(questionIndex + 1).padStart(2, '0')} <i>/ 40</i></span>
              </div>
              <h2>{currentQuestion.question}</h2>
              {feedback && (
                <div className={`feedback-panel ${feedback.correct ? 'is-correct' : 'is-wrong'}`}>
                  <div className="feedback-heading">
                    {feedback.correct ? <><Check size={17} /> คำตอบถูกต้อง · ประตูศิลาถูกปลดผนึก</> : <><X size={17} /> ยังไม่ถูกต้อง · ลองจดจำคำตอบนี้ไว้</>}
                  </div>
                  <p>{feedback.explanation}</p>
                  {!feedback.correct && <small>คำตอบที่ถูกต้อง: {feedback.correctAnswer} — {currentQuestion.choices[feedback.correctAnswer]}</small>}
                </div>
              )}
            </div>
          </section>

          <section className="answer-dock" aria-label="ตัวเลือกคำตอบ">
            <div className="answer-instruction">
              <span className="instruction-gem" />
              {inputMode === 'camera' ? 'เลือกคำตอบด้วยท่าทาง แล้วค้างไว้ 1.7 วินาที' : 'เลือกแผ่นศิลาที่มีคำตอบถูกต้อง'}
              <span className="instruction-gem" />
            </div>
            <div className="answer-grid">
              {CHOICE_KEYS.map((key) => {
                const meta = CHOICE_META[key];
                const Icon = meta.icon;
                const selected = feedback?.selected === key;
                const isCorrect = feedback?.correctAnswer === key;
                let stateClass = '';
                if (feedback && isCorrect) stateClass = 'answer-correct';
                else if (feedback && selected) stateClass = 'answer-wrong';
                return (
                  <button
                    className={`answer-card ${stateClass}`}
                    key={key}
                    onClick={() => handleAnswer(key)}
                    disabled={Boolean(feedback)}
                  >
                    <span className="answer-key">{key}</span>
                    <span className="answer-copy"><b>{currentQuestion.choices[key]}</b><small><Icon size={13} /> {meta.hint}</small></span>
                    {feedback && isCorrect && <span className="answer-state"><Check size={17} /></span>}
                    {feedback && selected && !feedback.correct && <span className="answer-state"><X size={17} /></span>}
                  </button>
                );
              })}
            </div>
            <div className="keyboard-hint"><span>1</span> A <span>2</span> B <span>3</span> C <i>·</i> {inputMode === 'camera' ? 'หรือใช้เมาส์คลิกได้เสมอ' : 'กดตัวเลขบนคีย์บอร์ดเพื่อตอบ'}</div>
          </section>
        </>
      )}

      {started && finished && (
        <section className="finish-overlay">
          <div className="finish-card parchment-card">
            <div className="finish-emblem"><Medal size={34} /></div>
            <div className="eyebrow"><Sparkles size={14} /> EXPEDITION COMPLETED</div>
            <h2>คุณพิชิตวิหาร<br /><span>แห่งความรู้แล้ว!</span></h2>
            <div className="final-score"><strong>{score}</strong><span>คะแนนจาก {deck.length * 10} คะแนน</span></div>
            <div className="finish-summary"><b>{Math.round((score / (deck.length * 10)) * 100)}%</b><span>ความแม่นยำในการตอบ</span></div>
            <p>คริสตัลแห่งความรู้กลับมาส่องสว่างอีกครั้ง การเดินทางครั้งใหม่จะได้รับชุดคำถามที่สุ่มลำดับใหม่ทั้งหมด</p>
            <button className="start-button" onClick={replayGame}>เล่นอีกครั้ง <RotateCcw size={17} /></button>
          </div>
        </section>
      )}

      {started && inputMode === 'camera' && !finished && (
        <CameraPreview
          videoRef={pose.videoRef}
          canvasRef={pose.canvasRef}
          statusMessage={pose.statusMessage}
          loading={pose.status === 'loading'}
          candidate={pose.candidate}
          holdProgress={pose.holdProgress}
        />
      )}

      <footer className="bottom-credits">
        <span><AudioLines size={13} /> FIELD LOG 001</span>
        <span className="credits-separator">/</span>
        <span>COMPUTER & MAINTENANCE</span>
        <span className="credits-separator">/</span>
        <span>ANCIENT JUNGLE ARCHIVE</span>
      </footer>

      <div className="control-legend">
        <span><CircleHelp size={13} /> HOW TO PLAY</span>
        {inputMode === 'camera' ? <span>ค้างท่าทาง 1.7 วินาทีเพื่อยืนยัน</span> : <span>คลิกคำตอบ หรือใช้ปุ่ม 1 / 2 / 3</span>}
      </div>
    </main>
  );
}
