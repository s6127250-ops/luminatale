export type AgeStage = "3-5" | "6-8" | "9-12" | "13-17" | "18+";

export interface UserProfile {
  ageStage: AgeStage;
  nickname: string;
  favoriteGenre: string;
  sleepNeed: string;
  defaultDuration: number;
  saveStories: boolean;
}

export interface NightInput {
  text: string;
  voiceNote?: string;
  imageName?: string;
  feeling: string;
  quietOnly: boolean;
  worldVariant?: string;
}

export interface FeedbackRecord {
  storyId: string;
  feltSofter: "yes" | "some" | "no";
  brightnessComfort: "soft" | "bright" | "dim";
  wantsSimilar: boolean;
  createdAt: string;
}

export interface StorySegment {
  id: string;
  part: "entering" | "development" | "quieting" | "sleep";
  heading: string;
  startTime: number;
  duration: number;
  text: string;
  emotion: string;
  narrativeIntensity: number;
  lightColor: string;
  brightness: number;
  transitionDuration: number;
  narrationSpeed: number;
  narrationVolume: number;
  pauseAfter: number;
  isSleepTransition: boolean;
}

export interface Story {
  id: string;
  title: string;
  theme: string;
  totalDuration: number;
  outline: {
    protagonist: string;
    companion: string;
    place: string;
    relationship: string;
    importantObject: string;
    throughline: string;
  };
  segments: StorySegment[];
  createdAt: string;
  clues: {
    remembered: string[];
    destination: string;
    rhythm: string;
    lightMood: string;
  };
}
