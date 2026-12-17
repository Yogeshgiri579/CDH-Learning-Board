import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultQuizQuestions } from '../models/Quiz.js';
import { sessionQuizQuestions } from '../../shared/sessionQuizQuestions.mjs';
import { beginnerQuestionRewrites } from '../../shared/quizBeginnerRewrites.mjs';

const reviewedTags = [
  'Hypervisors',
  'MultiAZ',
  'Release',
  'MFA',
  'RootUser',
  'AutoScaling',
  'AccessKeys',
];

test('reviewed practice questions do not make the correct option the longest', () => {
  const questionBank = [...defaultQuizQuestions, ...sessionQuizQuestions];

  for (const tag of reviewedTags) {
    const question = questionBank.find(
      (item) => item.tags?.includes(tag) && !item.tags.includes('Session Summary')
    );
    assert.ok(question, `Expected a reviewed ${tag} question`);

    const correctLength = question.options[question.correctIndex].length;
    const longestDistractorLength = Math.max(
      ...question.options.filter((_, index) => index !== question.correctIndex).map((option) => option.length)
    );
    assert.ok(
      correctLength < longestDistractorLength,
      `${tag} question still has the longest correct option`
    );
  }
});

test('rewritten Beginner questions have valid options and varied correct-answer lengths', () => {
  const correctLengthRanks = [0, 0, 0, 0];

  for (const rewrite of beginnerQuestionRewrites) {
    const sourceSessionNumber = rewrite.seedSessionNumber ?? rewrite.sessionNumber;
    const question = sessionQuizQuestions.find(
      (item) =>
        item.sessionNumber === sourceSessionNumber &&
        item.question === rewrite.question
    );

    assert.ok(question, `Expected a seeded rewrite for ${rewrite.oldQuestion}`);
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.ok(
      Number.isInteger(question.correctIndex) &&
        question.correctIndex >= 0 &&
        question.correctIndex < question.options.length
    );

    const correctLength = question.options[question.correctIndex].length;
    correctLengthRanks[
      question.options.filter((option) => option.length < correctLength).length
    ] += 1;
  }

  assert.equal(beginnerQuestionRewrites.length, 49);
  assert.ok(
    correctLengthRanks.every((rankCount) => rankCount >= 8),
    `Expected answer lengths to vary by rank; found ${correctLengthRanks.join(', ')}`
  );
});
