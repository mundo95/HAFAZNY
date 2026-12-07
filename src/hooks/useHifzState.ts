import { useCallback, useEffect, useState } from 'react';
import {
  AyahProgressRecord,
  KhatmPlanState,
  LastReadPosition,
  LearningPath,
} from '../types/quran';
import { getDueRevisionQueue, updateAyahProgress } from '../utils/hifzPlanner';

const HIFZ_STORAGE_KEY = 'hafidhni_hifz_state_v1';

interface PersistedHifzData {
  lastRead: LastReadPosition | null;
  ayahProgress: Record<string, AyahProgressRecord>;
  khatmPlan: KhatmPlanState;
  learningPath: LearningPath;
}

const DEFAULT_HIFZ_DATA: PersistedHifzData = {
  lastRead: null,
  ayahProgress: {},
  khatmPlan: {
    targetDays: 30,
    pagesCompleted: 0,
    daysElapsed: 0,
    missedDays: 0,
    groupName: 'Family Khatm Circle',
    groupPagesTotal: 0,
  },
  learningPath: 'hifz',
};

export function useHifzState() {
  const [data, setData] = useState<PersistedHifzData>(() => {
    try {
      const raw = localStorage.getItem(HIFZ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedHifzData>;
        return {
          lastRead: parsed.lastRead ?? null,
          ayahProgress: parsed.ayahProgress ?? {},
          khatmPlan: { ...DEFAULT_HIFZ_DATA.khatmPlan, ...(parsed.khatmPlan ?? {}) },
          learningPath: parsed.learningPath ?? 'hifz',
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_HIFZ_DATA;
  });

  useEffect(() => {
    try {
      localStorage.setItem(HIFZ_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage errors
    }
  }, [data]);

  const setLastRead = useCallback(
    (surahNumber: number, ayahNumber: number, page: number) => {
      setData((prev) => ({
        ...prev,
        lastRead: {
          surahNumber,
          ayahNumber,
          page,
          updatedAt: Date.now(),
        },
      }));
    },
    []
  );

  const recordAyahReview = useCallback(
    (
      surahNumber: number,
      ayahNumber: number,
      outcome: 'strong' | 'review' | 'slip',
      missedWords: string[] = []
    ) => {
      const key = `${surahNumber}:${ayahNumber}`;
      setData((prev) => ({
        ...prev,
        ayahProgress: {
          ...prev.ayahProgress,
          [key]: updateAyahProgress(
            prev.ayahProgress[key],
            surahNumber,
            ayahNumber,
            outcome,
            missedWords
          ),
        },
      }));
    },
    []
  );

  const updateKhatmPlan = useCallback((patch: Partial<KhatmPlanState>) => {
    setData((prev) => ({
      ...prev,
      khatmPlan: { ...prev.khatmPlan, ...patch },
    }));
  }, []);

  const logKhatmPages = useCallback((pagesRead: number) => {
    setData((prev) => ({
      ...prev,
      khatmPlan: {
        ...prev.khatmPlan,
        pagesCompleted: Math.min(604, prev.khatmPlan.pagesCompleted + pagesRead),
        daysElapsed: prev.khatmPlan.daysElapsed + 1,
        groupPagesTotal: prev.khatmPlan.groupPagesTotal + pagesRead,
      },
    }));
  }, []);

  const recalibrateMissedDay = useCallback(() => {
    setData((prev) => ({
      ...prev,
      khatmPlan: {
        ...prev.khatmPlan,
        missedDays: prev.khatmPlan.missedDays + 1,
        targetDays: prev.khatmPlan.targetDays + 1,
      },
    }));
  }, []);

  const setLearningPath = useCallback((learningPath: LearningPath) => {
    setData((prev) => ({ ...prev, learningPath }));
  }, []);

  const hydrateHifzData = useCallback(
    (incoming: Partial<PersistedHifzData>) => {
      if (!incoming) return;
      setData((prev) => {
        const mergedProgress: Record<string, AyahProgressRecord> = {
          ...(incoming.ayahProgress ?? {}),
          ...prev.ayahProgress,
        };
        const nextPages = Math.max(
          prev.khatmPlan.pagesCompleted,
          incoming.khatmPlan?.pagesCompleted ?? 0
        );
        const nextLastRead =
          prev.lastRead && incoming.lastRead
            ? prev.lastRead.updatedAt >= incoming.lastRead.updatedAt
              ? prev.lastRead
              : incoming.lastRead
            : prev.lastRead ?? incoming.lastRead ?? null;

        return {
          lastRead: nextLastRead,
          ayahProgress: mergedProgress,
          khatmPlan: {
            ...prev.khatmPlan,
            ...(incoming.khatmPlan ?? {}),
            pagesCompleted: nextPages,
          },
          learningPath: incoming.learningPath ?? prev.learningPath,
        };
      });
    },
    []
  );

  const dueQueue = getDueRevisionQueue(data.ayahProgress);

  return {
    lastRead: data.lastRead,
    ayahProgress: data.ayahProgress,
    khatmPlan: data.khatmPlan,
    learningPath: data.learningPath,
    dueQueue,
    setLastRead,
    recordAyahReview,
    updateKhatmPlan,
    logKhatmPages,
    recalibrateMissedDay,
    setLearningPath,
    hydrateHifzData,
  };
}
