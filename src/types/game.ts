export type ChoiceKey = 'A' | 'B' | 'C';

export interface Question {
  id: number;
  category: string;
  question: string;
  choices: Record<ChoiceKey, string>;
  correctAnswer: ChoiceKey;
  explanation: string;
}

export interface AnswerFeedback {
  selected: ChoiceKey;
  correct: boolean;
  correctAnswer: ChoiceKey;
  explanation: string;
}

export type InputMode = 'mouse' | 'camera';
