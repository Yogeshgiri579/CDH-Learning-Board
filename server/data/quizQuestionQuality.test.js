import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultQuizQuestions } from '../models/Quiz.js';
import { sessionQuizQuestions } from '../../shared/sessionQuizQuestions.mjs';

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
