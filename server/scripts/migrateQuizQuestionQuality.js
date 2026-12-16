import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { defaultQuizQuestions, QuizQuestion } from '../models/Quiz.js';
import { sessionQuizQuestions } from '../../shared/sessionQuizQuestions.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../.env') });

const replacements = [
  {
    tag: 'MFA',
    oldQuestion: 'What was the key pedagogical decision made in Session 10 (AWS Day 1) about MFA?',
  },
  {
    tag: 'RootUser',
    oldQuestion: 'What is the difference between an AWS Root User and an IAM User?',
  },
  {
    tag: 'AutoScaling',
    oldQuestion: 'Why does vertical scaling NOT work with AWS Auto Scaling?',
  },
  {
    tag: 'AccessKeys',
    oldQuestion: 'What is an IAM Access Key + Secret Key used for in AWS?',
  },
  {
    tag: 'MultiAZ',
    oldQuestion: 'What is Amazon RDS Multi-AZ deployment?',
    sessionNumber: 17,
  },
  {
    tag: 'Release',
    oldQuestion: 'What is an Azure DevOps Release Pipeline?',
    sessionNumber: 54,
  },
  {
    tag: 'Hypervisors',
    oldQuestion: 'What is the difference between Type 1 and Type 2 hypervisors?',
    source: 'defaults',
    sessionNumber: 2,
  },
];

const connectAndMigrate = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/learnwithcdh';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  let missingReplacements = 0;
  for (const replacement of replacements) {
    const sourceQuestions = replacement.source === 'defaults'
      ? defaultQuizQuestions
      : sessionQuizQuestions;
    const sessionNumber = replacement.sessionNumber ?? 10;
    const updatedQuestion = sourceQuestions.find(
      (question) =>
        question.sessionNumber === sessionNumber &&
        question.tags?.includes(replacement.tag) &&
        !question.tags.includes('Session Summary')
    );
    if (!updatedQuestion) {
      throw new Error(`Updated question data not found for session ${sessionNumber} ${replacement.tag}`);
    }

    const update = {
      question: updatedQuestion.question,
      options: updatedQuestion.options,
      correctIndex: updatedQuestion.correctIndex,
      explanation: updatedQuestion.explanation,
      difficulty: updatedQuestion.difficulty,
      tags: updatedQuestion.tags,
    };
    const result = await QuizQuestion.updateOne(
      { sessionNumber: updatedQuestion.sessionNumber, question: replacement.oldQuestion },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      const refreshResult = await QuizQuestion.updateOne(
        { sessionNumber: updatedQuestion.sessionNumber, question: updatedQuestion.question },
        { $set: update }
      );
      if (refreshResult.matchedCount === 0) {
        missingReplacements += 1;
        console.error(`No matching question found for ${replacement.tag}.`);
        continue;
      }
      console.log(`Verified ${replacement.tag} question.`);
      continue;
    }

    console.log(`Updated ${replacement.tag} question.`);
  }

  if (missingReplacements > 0) {
    process.exitCode = 1;
  }
};

try {
  await connectAndMigrate();
} catch (error) {
  console.error('Unable to migrate quiz question content:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
