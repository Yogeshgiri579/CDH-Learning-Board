import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVEL_QUESTION_COUNTS, selectLevelQuizQuestions } from './levelQuiz.js';

const makeQuestions = (count) => Array.from({ length: count }, (_, index) => ({
  id: `question-${index}`,
  question: `Question ${index}`,
  tags: [],
}));

test('selects the requested number of curated questions for each difficulty', () => {
  for (const [difficulty, count] of Object.entries(LEVEL_QUESTION_COUNTS)) {
    assert.equal(selectLevelQuizQuestions(makeQuestions(20), difficulty).length, count);
  }
});

test('omits generated session-summary questions and avoids repeating the previous quiz when possible', () => {
  const questions = [
    ...makeQuestions(10),
    { id: 'generated', question: 'Quote recall', tags: ['Session Summary'] },
  ];
  const previousQuestions = questions.slice(0, 5);
  const nextQuestions = selectLevelQuizQuestions(questions, 'Beginner', previousQuestions);

  assert.equal(nextQuestions.length, 5);
  assert.ok(nextQuestions.every((question) => question.id !== 'generated'));
  assert.ok(nextQuestions.every((question) => !previousQuestions.includes(question)));
});

test('reports an actionable error when there are not enough curated questions', () => {
  assert.throws(
    () => selectLevelQuizQuestions(makeQuestions(4), 'Beginner'),
    /needs 5 curated questions, but only 4 are available/
  );
});
