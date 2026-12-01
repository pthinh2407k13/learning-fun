import type { StudentQuestion, SubmitAnswerResponse } from '../../types/models';

export interface GameSoundControls {
  muted: boolean;
  toggleMute: () => void;
  playClick: () => void;
  playCorrect: () => void;
  playCombo: () => void;
  playBoost: () => void;
  playWrong: () => void;
  playComplete: () => void;
}

export interface GameEngineProps {
  sessionId: string;
  questions: StudentQuestion[];
  onSubmitAnswer: (
    questionId: string,
    payload: Record<string, unknown>
  ) => Promise<SubmitAnswerResponse>;
  onFinish: (finalScore: number, correctCount: number, elapsedSeconds: number) => void;
  sound: GameSoundControls;
}
