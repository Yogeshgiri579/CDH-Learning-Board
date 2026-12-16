import React, { useState } from 'react';
import { BookOpen, LoaderCircle, X } from 'lucide-react';
import { api } from '../services/api';
import { LEVEL_QUESTION_COUNTS, selectLevelQuizQuestions } from '../utils/levelQuiz';
import { shuffleQuizAnswers } from '../utils/shuffleQuizAnswers';

const LEVELS = [
  {
    difficulty: 'Beginner',
    title: 'Basic',
    description: 'Build confidence with the fundamentals.',
    questionCount: LEVEL_QUESTION_COUNTS.Beginner,
    color: 'text-emerald-300 border-emerald-700/70 hover:border-emerald-400',
  },
  {
    difficulty: 'Intermediate',
    title: 'Intermediate',
    description: 'Apply concepts to practical scenarios.',
    questionCount: LEVEL_QUESTION_COUNTS.Intermediate,
    color: 'text-sky-300 border-sky-700/70 hover:border-sky-400',
  },
  {
    difficulty: 'Advanced',
    title: 'Advanced',
    description: 'Challenge yourself with deeper concepts.',
    questionCount: LEVEL_QUESTION_COUNTS.Advanced,
    color: 'text-violet-300 border-violet-700/70 hover:border-violet-400',
  },
];

const quizQuestionCache = new Map();

export function QuizLevelModal({ isOpen, onClose, onStart }) {
  const [loadingDifficulty, setLoadingDifficulty] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleStart = async (difficulty) => {
    setLoadingDifficulty(difficulty);
    setErrorMessage('');
    try {
      let questions = quizQuestionCache.get(difficulty);
      if (!questions) {
        const response = await api.getQuizzes({ difficulty });
        if (!response?.success) {
          setErrorMessage(response?.message || 'Unable to load quizzes. Please try again.');
          return;
        }
        questions = response.questions || [];
        if (questions.length > 0) quizQuestionCache.set(difficulty, questions);
      }

      if (questions.length === 0) {
        setErrorMessage(`There are no ${difficulty.toLowerCase()} questions available yet.`);
        return;
      }

      const selectedQuestions = selectLevelQuizQuestions(questions, difficulty);
      onStart({
        id: `level-${difficulty.toLowerCase()}`,
        title: `${difficulty} Level Quiz`,
        difficulty,
        questions: shuffleQuizAnswers(selectedQuestions),
      });
    } catch (error) {
      console.error(`Unable to load ${difficulty} quiz:`, error);
      setErrorMessage(error.message || 'Unable to load quizzes. Please try again.');
    } finally {
      setLoadingDifficulty('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-level-title"
        className="w-full max-w-xl rounded-2xl border border-[#30363d] bg-[#0d1117] p-5 sm:p-7 text-[#f0f6fc] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 text-[#58a6ff] mb-1">
              <BookOpen className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Practice quiz</span>
            </div>
            <h2 id="quiz-level-title" className="text-xl font-bold text-white">Choose your level</h2>
            <p className="text-sm text-[#8b949e] mt-1">Questions and rankings are separated by difficulty.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8b949e] hover:text-white hover:bg-[#21262d]"
            aria-label="Close level selection"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid gap-3">
          {LEVELS.map((level) => (
            <button
              key={level.difficulty}
              type="button"
              onClick={() => handleStart(level.difficulty)}
              disabled={Boolean(loadingDifficulty)}
              className={`flex items-center justify-between gap-4 rounded-xl border bg-[#161b22] px-4 py-4 text-left transition-colors disabled:opacity-60 ${level.color}`}
            >
              <span>
                <span className="block font-bold text-white">{level.title}</span>
                <span className="block text-xs text-[#8b949e] mt-1">{level.description}</span>
                <span className="block text-xs text-[#8b949e] mt-1">{level.questionCount} questions</span>
              </span>
              {loadingDifficulty === level.difficulty && (
                <LoaderCircle className="w-5 h-5 animate-spin flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
        {errorMessage && (
          <p role="alert" className="text-sm text-rose-300 mt-4">{errorMessage}</p>
        )}
      </section>
    </div>
  );
}
