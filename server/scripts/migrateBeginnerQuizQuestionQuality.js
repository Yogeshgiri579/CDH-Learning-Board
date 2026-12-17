import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { QuizQuestion } from '../models/Quiz.js';
import { beginnerQuestionRewrites } from '../../shared/quizBeginnerRewrites.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../.env') });

const hasSummaryTag = (question) =>
  question.tags?.some((tag) => String(tag).toLowerCase() === 'session summary');

const assertUniqueValidOptions = (options, correctIndex, id) => {
  if (
    options.length !== 4 ||
    new Set(options).size !== 4 ||
    !Number.isInteger(correctIndex) ||
    correctIndex < 0 ||
    correctIndex >= options.length
  ) {
    throw new Error(`Invalid rewritten answer set for question ${id}`);
  }
};

const migrate = async () => {
  if (beginnerQuestionRewrites.length !== 49) {
    throw new Error(`Expected 49 Beginner rewrites; found ${beginnerQuestionRewrites.length}`);
  }

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/learnwithcdh';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  const expectedIds = new Set(beginnerQuestionRewrites.map(({ id }) => id));
  if (expectedIds.size !== beginnerQuestionRewrites.length) {
    throw new Error('Beginner rewrite manifest contains duplicate database IDs');
  }

  const activeQuestions = await QuizQuestion.find({
    difficulty: 'Beginner',
    tags: { $nin: ['Session Summary'] },
  }).lean();
  if (activeQuestions.length !== expectedIds.size) {
    throw new Error(
      `Refusing to migrate: expected exactly ${expectedIds.size} active Beginner questions; found ${activeQuestions.length}`
    );
  }

  const byId = new Map(activeQuestions.map((question) => [String(question._id), question]));
  const pendingUpdates = [];
  for (const rewrite of beginnerQuestionRewrites) {
    const stored = byId.get(rewrite.id);
    if (
      !stored ||
      stored.sessionNumber !== rewrite.sessionNumber ||
      stored.difficulty !== 'Beginner' ||
      hasSummaryTag(stored)
    ) {
      throw new Error(`Refusing to migrate: selector mismatch for question ${rewrite.id}`);
    }

    assertUniqueValidOptions(rewrite.options, stored.correctIndex, rewrite.id);
    if (stored.question === rewrite.question) {
      if (JSON.stringify(stored.options) !== JSON.stringify(rewrite.options)) {
        throw new Error(`Refusing to migrate: partially changed question ${rewrite.id}`);
      }
      continue;
    }
    if (stored.question !== rewrite.oldQuestion) {
      throw new Error(`Refusing to migrate: source wording changed for question ${rewrite.id}`);
    }

    pendingUpdates.push({ rewrite, stored });
  }

  for (const { rewrite, stored } of pendingUpdates) {
    const result = await QuizQuestion.updateOne(
      {
        _id: stored._id,
        sessionNumber: rewrite.sessionNumber,
        difficulty: 'Beginner',
        question: rewrite.oldQuestion,
        options: stored.options,
        tags: { $nin: ['Session Summary'] },
      },
      { $set: { question: rewrite.question, options: rewrite.options } }
    );
    if (result.matchedCount !== 1 || result.modifiedCount !== 1) {
      throw new Error(`Question ${rewrite.id} did not match its exact migration selector`);
    }
  }

  const migratedQuestions = await QuizQuestion.find({
    _id: { $in: [...expectedIds].map((id) => new mongoose.Types.ObjectId(id)) },
  }).lean();
  if (migratedQuestions.length !== expectedIds.size) {
    throw new Error('Post-migration verification did not find all 49 questions');
  }

  for (const rewrite of beginnerQuestionRewrites) {
    const stored = byId.get(rewrite.id);
    const updated = migratedQuestions.find((question) => String(question._id) === rewrite.id);
    if (
      updated?.question !== rewrite.question ||
      JSON.stringify(updated.options) !== JSON.stringify(rewrite.options) ||
      updated.correctIndex !== stored.correctIndex ||
      updated.explanation !== stored.explanation ||
      updated.difficulty !== stored.difficulty ||
      JSON.stringify(updated.tags) !== JSON.stringify(stored.tags)
    ) {
      throw new Error(`Post-migration verification failed for question ${rewrite.id}`);
    }
  }

  console.log(JSON.stringify({
    eligible: activeQuestions.length,
    updated: pendingUpdates.length,
    alreadyUpdated: activeQuestions.length - pendingUpdates.length,
    excludedGeneratedSummaries: true,
  }));
};

try {
  await migrate();
} catch (error) {
  console.error('Unable to migrate Beginner quiz question content:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
