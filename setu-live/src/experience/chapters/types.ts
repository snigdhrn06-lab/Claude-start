export interface ChapterProps {
  step: number;
  setStep: (s: number) => void;
  next: () => void;
  playing: boolean;
}
