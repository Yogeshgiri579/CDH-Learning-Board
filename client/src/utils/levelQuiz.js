import { LEVEL_QUESTION_COUNTS } from '../../../shared/quizLevels.mjs';

export { LEVEL_QUESTION_COUNTS };

const getQuestionKey = (question) => question._id || question.id || question.question;

const shuffle = (items, random) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};

export const selectLevelQuizQuestions = (
  questions,
  difficulty,
  previousQuestions = [],
  random = Math.random
) => {
  const requiredCount = LEVEL_QUESTION_COUNTS[difficulty];
  if (!requiredCount) {
    throw new RangeError(`Unsupported quiz difficulty: ${difficulty}`);
  }
  if (!Array.isArray(questions)) {
    throw new TypeError('Quiz questions must be an array');
  }

  const questionPool = [
    ...new Map(
      questions
        .filter((question) => (
          !question.tags?.some((tag) => String(tag).toLowerCase() === 'session summary')
        ))
        .map((question) => [getQuestionKey(question), question])
    ).values(),
  ];
  const previousKeys = new Set(previousQuestions.map(getQuestionKey));
  const unseenQuestions = questionPool.filter(
    (question) => !previousKeys.has(getQuestionKey(question))
  );
  const candidates = unseenQuestions.length >= requiredCount ? unseenQuestions : questionPool;

  if (candidates.length < requiredCount) {
    throw new Error(
      `${difficulty} practice needs ${requiredCount} curated questions, but only ${candidates.length} are available.`
    );
  }

  return shuffle(candidates, random).slice(0, requiredCount);
};
