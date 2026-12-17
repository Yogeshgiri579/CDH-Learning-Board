import assert from 'node:assert/strict';
import test from 'node:test';
import { sessionQuizQuestions } from '../../shared/sessionQuizQuestions.mjs';

const MODULE_DIFFICULTY = {
  m1: 'Beginner',
  m2: 'Beginner',
  m3: 'Intermediate',
  m4: 'Intermediate',
  m5: 'Intermediate',
  m6: 'Intermediate',
  m7: 'Advanced',
  m8: 'Advanced',
  m9: 'Advanced',
  m10: 'Advanced',
};

test('no question in sessionQuizQuestions makes the correct option the longest', () => {
  assert.ok(sessionQuizQuestions.length > 0, 'Expected seeded sessionQuizQuestions');

  for (const question of sessionQuizQuestions) {
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(
      Number.isInteger(question.correctIndex) &&
        question.correctIndex >= 0 &&
        question.correctIndex < question.options.length
    );

    const correctLength = question.options[question.correctIndex].length;
    const longestDistractorLength = Math.max(
      ...question.options
        .filter((_, index) => index !== question.correctIndex)
        .map((option) => option.length)
    );
    assert.ok(
      correctLength < longestDistractorLength,
      `Question "${question.question.slice(0, 50)}..." has the longest option as correct`
    );
  }
});

test('all questions strictly match their module difficulty level', () => {
  for (const question of sessionQuizQuestions) {
    const expectedDifficulty = MODULE_DIFFICULTY[question.moduleId];
    assert.ok(expectedDifficulty, `Unknown moduleId: ${question.moduleId}`);
    assert.equal(
      question.difficulty,
      expectedDifficulty,
      `Question in ${question.moduleId} has difficulty ${question.difficulty}, expected ${expectedDifficulty}`
    );
  }
});
