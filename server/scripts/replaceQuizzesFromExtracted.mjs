import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { QuizQuestion } from '../models/Quiz.js';
import { sessionsData } from '../data/sessionsData.js';

dotenv.config({ path: path.resolve('server/.env') });

const extractedPath = 'C:\\Users\\WINDOWS 11\\.gemini\\antigravity\\brain\\f2696609-1ae4-4bad-a0d0-63e8e52e13c6\\scratch\\extracted_qas_filtered.json';
const rawData = JSON.parse(fs.readFileSync(extractedPath, 'utf8'));

const sessionModuleMap = new Map(
  sessionsData.map((s) => [s.sessionNumber, s.moduleId || 'm1'])
);

function cleanText(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^(?:answer|ans|a)\s*[:.-]\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizeAnswer(answer) {
  const cleaned = cleanText(answer);
  if (cleaned.length <= 160) return cleaned;
  const firstSentence = cleaned.match(/^[^.!?]+[.!?]/);
  if (firstSentence && firstSentence[0].length >= 25 && firstSentence[0].length <= 180) {
    return firstSentence[0].trim();
  }
  return cleaned.slice(0, 157).trim() + '...';
}

// Collect all valid Q&As with sessionNumber & moduleId
const allItems = [];
for (const entry of rawData) {
  const match = entry.file.match(/^Session-(\d+)/i);
  if (!match) continue;
  const sessionNumber = parseInt(match[1], 10);
  const moduleId = sessionModuleMap.get(sessionNumber) || 'm1';

  for (const qa of entry.qas) {
    const q = cleanText(qa.question);
    const correctOpt = summarizeAnswer(qa.answer);
    const explanation = cleanText(qa.answer).slice(0, 500);
    if (q.length < 12 || correctOpt.length < 8) continue;
    allItems.push({ sessionNumber, moduleId, question: q, correctOpt, explanation });
  }
}

// Group unique distractor strings by sessionNumber and by moduleId
const poolBySession = new Map();
const poolByModule = new Map();
for (const item of allItems) {
  if (!poolBySession.has(item.sessionNumber)) poolBySession.set(item.sessionNumber, []);
  const sPool = poolBySession.get(item.sessionNumber);
  if (!sPool.includes(item.correctOpt)) sPool.push(item.correctOpt);

  if (!poolByModule.has(item.moduleId)) poolByModule.set(item.moduleId, []);
  const mPool = poolByModule.get(item.moduleId);
  if (!mPool.includes(item.correctOpt)) mPool.push(item.correctOpt);
}
const globalPool = Array.from(new Set(allItems.map((i) => i.correctOpt)));

const difficultyForModule = (moduleId) => {
  if (moduleId === 'm1' || moduleId === 'm2') return 'Beginner';
  if (['m3', 'm4', 'm5', 'm6'].includes(moduleId)) return 'Intermediate';
  return 'Advanced';
};

const pickDistractors = (pool, correctOpt, seed, existing) => {
  if (!pool || pool.length === 0) return;
  let cursor = seed % pool.length;
  let attempts = 0;
  while (existing.length < 4 && attempts < pool.length) {
    const candidate = pool[cursor];
    if (candidate !== correctOpt && !existing.includes(candidate)) {
      existing.push(candidate);
    }
    cursor = (cursor + 1) % pool.length;
    attempts += 1;
  }
};

const mcqs = allItems.map((item, idx) => {
  const options = [item.correctOpt];
  const seed = idx * 7 + item.sessionNumber * 13 + 3;

  // 1. Prefer same-session distractors
  pickDistractors(poolBySession.get(item.sessionNumber), item.correctOpt, seed, options);
  // 2. Fall back to same-module distractors
  if (options.length < 4) {
    pickDistractors(poolByModule.get(item.moduleId), item.correctOpt, seed, options);
  }
  // 3. Final fallback to global pool
  if (options.length < 4) {
    pickDistractors(globalPool, item.correctOpt, seed, options);
  }

  // Deterministic shuffle
  const correctIndex = (idx + item.sessionNumber) % options.length;
  if (correctIndex !== 0) {
    [options[0], options[correctIndex]] = [options[correctIndex], options[0]];
  }

  return {
    sessionNumber: item.sessionNumber,
    moduleId: item.moduleId,
    question: item.question,
    options,
    correctIndex,
    explanation: item.explanation,
    difficulty: difficultyForModule(item.moduleId),
    tags: [`Session ${item.sessionNumber}`, 'Interview Q&A'],
  };
});

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGODB_URI or MONGO_URI not found in server/.env');
  }
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  const delRes = await QuizQuestion.deleteMany({});
  console.log(`Deleted ${delRes.deletedCount} existing QuizQuestion records.`);

  const inserted = await QuizQuestion.insertMany(mcqs, { ordered: false });
  console.log(`Inserted ${inserted.length} new QuizQuestion records.`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
