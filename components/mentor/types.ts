export interface MentorModelOption {
  providerSlug: string;
  providerDisplayName: string;
  modelId: string;
  displayName: string;
  description: string;
  categoryTags: string[];
  contextWindow: number;
  isFreeTier: boolean;
  supportsStreaming: boolean;
  supportsVision: boolean;
  supportsFiles: boolean;
  supportsVoice: boolean;
  recommended: boolean;
}

export interface MentorAttachmentRef {
  id: string;
  fileName: string;
  kind: "image" | "pdf" | "document" | "code";
  mimeType: string;
  sizeBytes: number;
  extractedPreview?: string | null;
}

export interface MentorConversationSummary {
  id: string;
  title: string;
  mode: string;
  selectedProvider: string | null;
  selectedModel: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface MentorChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  providerSlug?: string | null;
  modelId?: string | null;
  attachmentsJson?: MentorAttachmentRef[] | null;
  feedback?: "up" | "down" | null;
  status?: string;
  createdAt: string;
}

export interface MentorPreferencesData {
  defaultProvider: string | null;
  defaultModel: string | null;
  responseStyle: "concise" | "balanced" | "detailed";
  personalizedLearning: boolean;
  voiceName: "Kore" | "Puck" | "Aoede";
  voiceLanguage: "en" | "hi" | "te" | "ur";
  autoDetectLanguage: boolean;
  speakingSpeed: "0.8x" | "1.0x" | "1.2x" | "1.5x";
  conciseVoice: boolean;
  autoTranscription: boolean;
  mentorHistoryEnabled: boolean;
}

export interface StudentLearningContextView {
  roleTitle: string | null;
  branch: string | null;
  yearOfStudy: number | null;
  completedLessonsCount: number;
  currentStepTitle: string | null;
  topSkills: Array<{ name: string; proficiency: string }>;
  recentProjectsCount: number;
  summaryLine: string;
}

export interface UsageAndCreditsData {
  account: {
    balance: number;
    monthlyAllocation: number;
    usedThisMonth: number;
    dailyUsed: number;
    dailyLimit: number;
    cycleResetAt: string;
  };
  byFeature: {
    text: number;
    voice: number;
    attachment: number;
  };
  byModel: Array<{
    modelId: string;
    providerSlug: string;
    requests: number;
    tokens: number;
    credits: number;
  }>;
  transactions: Array<{
    id: string;
    feature: string;
    providerSlug: string | null;
    modelId: string | null;
    delta: number;
    balanceAfter: number;
    description: string;
    createdAt: string;
  }>;
}
