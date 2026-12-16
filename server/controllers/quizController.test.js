import assert from 'node:assert/strict';
import test from 'node:test';
import { getQuizzes } from './quizController.js';
import { LEVEL_QUESTION_COUNTS } from '../../shared/quizLevels.mjs';

test('difficulty quiz responses provide enough curated questions without generated summary items', async () => {
  for (const [difficulty, requiredCount] of Object.entries(LEVEL_QUESTION_COUNTS)) {
    let responseBody;
    const response = {
      json(body) {
        responseBody = body;
        return this;
      },
      status() {
        return this;
      },
    };

    await getQuizzes({ query: { difficulty } }, response);

    assert.equal(responseBody.success, true);
    assert.ok(responseBody.questions.length >= requiredCount);
    assert.ok(responseBody.questions.every(
      (question) => !question.tags?.includes('Session Summary')
    ));
  }
});
