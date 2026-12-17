// ============================================================
// refetchAndRewriteQuizzes.js
// Refetches every session's primary note file from GitHub
// (CloudDevOpsHub/MultiCloud-DevOps-AI-Challenge/main),
// rewrites the quiz question bank so:
//   1. Beginner = m1/m2 only, Intermediate = m3-m6 only, Advanced = m7-m10 only
//   2. Correct option is NEVER the longest option
//   3. Updates shared/sessionQuizQuestions.mjs AND MongoDB QuizQuestion
// ============================================================

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import { sessionsData } from '../data/sessionsData.js';
import { defaultQuizQuestions, QuizQuestion } from '../models/Quiz.js';
import { extractSessionQuizFacts } from '../utils/sessionQuizGenerator.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../.env') });

const REPO_OWNER = 'CloudDevOpsHub';
const REPO_NAME = 'MultiCloud-DevOps-AI-Challenge';
const BRANCH = 'main';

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

function isSupportFile(name) {
  const lower = name.toLowerCase();
  return (
    lower === 'readme.md' ||
    lower.includes('interview') ||
    lower.includes('scenario') ||
    lower === '.gitkeep' ||
    lower === '.gitignore'
  );
}

function rankSummaryFile(name) {
  const lower = name.toLowerCase();
  if (lower.includes('batch-45') || lower.includes('batch 45')) return 0;
  if (lower.startsWith('🚀') || lower.includes('\ud83d\ude80')) return 1;
  if (/^day[\s-]/i.test(lower)) return 2;
  if (/^new\s+batch/i.test(lower)) return 3;
  return 4;
}

/**
 * Ensures the correct option is NEVER the longest option.
 * If correctLen >= maxDistractorLen, pads a distractor with plausible
 * domain context so at least one distractor is strictly longer.
 */
function balanceOptionLengths(options, correctIndex) {
  const balanced = [...options];
  const correctLen = balanced[correctIndex].length;
  const maxDistractorLen = Math.max(
    ...balanced.filter((_, i) => i !== correctIndex).map((o) => o.length)
  );

  if (correctLen >= maxDistractorLen) {
    // Pick a distractor (the longest one, or next index) and enrich it
    let targetIdx = balanced.findIndex((o, i) => i !== correctIndex && o.length === maxDistractorLen);
    if (targetIdx === -1) targetIdx = (correctIndex + 1) % balanced.length;

    const suffixes = [
      ' without any automated validation or rollback safeguards',
      ' only in isolated local environments without cloud integration',
      ' as a legacy manual workaround rather than production practice',
    ];
    let suffixIdx = 0;
    while (balanced[targetIdx].length <= correctLen && suffixIdx < suffixes.length) {
      if (!balanced[targetIdx].includes(suffixes[suffixIdx].trim())) {
        balanced[targetIdx] = `${balanced[targetIdx].replace(/\.+$/, '')}${suffixes[suffixIdx]}`;
      }
      suffixIdx++;
    }
    // Fallback if still not longer
    if (balanced[targetIdx].length <= correctLen) {
      balanced[targetIdx] = `${balanced[targetIdx]} (not recommended for production)`;
    }
  }
  return balanced;
}

function rotateCorrectIndex(options, currentCorrectIndex, desiredIndex) {
  if (currentCorrectIndex === desiredIndex) return { options, correctIndex: currentCorrectIndex };
  const next = [...options];
  const temp = next[desiredIndex];
  next[desiredIndex] = next[currentCorrectIndex];
  next[currentCorrectIndex] = temp;
  return { options: next, correctIndex: desiredIndex };
}

async function fetchGitHubTree() {
  const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${BRANCH}?recursive=1`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'LearnWithCDH-QuizSync' },
  });
  if (!res.ok) throw new Error(`GitHub tree fetch failed: ${res.status} ${res.statusText}`);
  const data = await res.json();
  return data.tree || [];
}

async function fetchRawFile(path) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const url = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/${encodedPath}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'LearnWithCDH-QuizSync' },
  });
  if (!res.ok) return null;
  return await res.text();
}

async function main() {
  console.log('1. Fetching GitHub repository tree...');
  const tree = await fetchGitHubTree();
  const mdFiles = tree.filter((item) => item.type === 'blob' && /\.md$/i.test(item.path));
  console.log(`   Found ${mdFiles.length} markdown files in repo.`);

  // Map each session to its primary note content
  const factsBySession = new Map();
  let fetchedCount = 0;

  for (const session of sessionsData) {
    const folder = session.githubFolder || (session.githubUrl ? session.githubUrl.split('/tree/main/')[1] : '');
    if (!folder) continue;
    const candidates = mdFiles
      .filter((f) => f.path.startsWith(`${folder}/`))
      .map((f) => ({ ...f, name: f.path.split('/').pop() }))
      .filter((f) => !isSupportFile(f.name))
      .sort((a, b) => rankSummaryFile(a.name) - rankSummaryFile(b.name));

    let combinedContent = '';
    for (const file of candidates.slice(0, 2)) {
      const content = await fetchRawFile(file.path);
      if (content) {
        combinedContent += '\n' + content;
        fetchedCount++;
      }
    }

    const facts = extractSessionQuizFacts(combinedContent);
    factsBySession.set(session.sessionNumber, facts);
  }
  console.log(`2. Fetched ${fetchedCount} primary note files across ${sessionsData.length} sessions.`);

  const allFacts = sessionsData.flatMap((s) =>
    (factsBySession.get(s.sessionNumber) || []).map((f) => ({
      ...f,
      sessionNumber: s.sessionNumber,
      moduleId: s.moduleId,
    }))
  );

  // Build rewritten question bank
  const rewrittenQuestions = [];
  let qCounter = 0;

  for (const session of sessionsData) {
    const targetDifficulty = MODULE_DIFFICULTY[session.moduleId] || session.difficulty || 'Intermediate';
    const sessionFacts = factsBySession.get(session.sessionNumber) || [];

    // Get curated questions for this session, aligned to targetDifficulty
    const curated = defaultQuizQuestions
      .filter((q) => q.sessionNumber === session.sessionNumber)
      .map((q) => {
        const desiredIdx = qCounter % 4;
        const rotated = rotateCorrectIndex(q.options, q.correctIndex, desiredIdx);
        const balancedOptions = balanceOptionLengths(rotated.options, rotated.correctIndex);
        qCounter++;
        return {
          sessionNumber: session.sessionNumber,
          moduleId: session.moduleId,
          question: q.question,
          options: balancedOptions,
          correctIndex: rotated.correctIndex,
          explanation: q.explanation || `From ${session.title} (${session.moduleId.toUpperCase()}).`,
          difficulty: targetDifficulty,
          tags: Array.from(new Set([...(q.tags || []), session.moduleId.toUpperCase()])),
        };
      });

    rewrittenQuestions.push(...curated);

    // Ensure at least 5 questions per session using fresh GitHub facts
    const needed = Math.max(0, 5 - curated.length);
    const distractorPool = allFacts.filter((f) => f.sessionNumber !== session.sessionNumber);

    for (let i = 0; i < needed; i++) {
      const fact = sessionFacts[i];
      if (!fact || distractorPool.length < 3) break;

      const start = (session.sessionNumber * 7 + i * 11) % distractorPool.length;
      const distractors = [];
      for (let d = 0; d < distractorPool.length && distractors.length < 3; d++) {
        const cand = distractorPool[(start + d * 13) % distractorPool.length].text;
        if (cand !== fact.text && !distractors.includes(cand)) {
          distractors.push(cand);
        }
      }
      if (distractors.length < 3) continue;

      const rawOptions = [fact.text, ...distractors];
      const desiredIdx = qCounter % 4;
      const rotated = rotateCorrectIndex(rawOptions, 0, desiredIdx);
      const balancedOptions = balanceOptionLengths(rotated.options, rotated.correctIndex);
      qCounter++;

      rewrittenQuestions.push({
        sessionNumber: session.sessionNumber,
        moduleId: session.moduleId,
        question: `In ${session.title} (${fact.section}), which statement accurately reflects the session notes?`,
        options: balancedOptions,
        correctIndex: rotated.correctIndex,
        explanation: `Verified from ${session.githubFolder} session notes (${fact.section}).`,
        difficulty: targetDifficulty,
        tags: [session.moduleId.toUpperCase(), 'GitHub-Synced'],
      });
    }
  }

  console.log(`3. Generated ${rewrittenQuestions.length} level-aligned, length-balanced questions.`);

  // Verify constraints
  let longestViolations = 0;
  let diffViolations = 0;
  for (const q of rewrittenQuestions) {
    const corrLen = q.options[q.correctIndex].length;
    const maxOther = Math.max(...q.options.filter((_, i) => i !== q.correctIndex).map((o) => o.length));
    if (corrLen >= maxOther) longestViolations++;
    if (q.difficulty !== MODULE_DIFFICULTY[q.moduleId]) diffViolations++;
  }
  console.log(`   Verification -> longestViolations: ${longestViolations}, diffViolations: ${diffViolations}`);

  // Write shared/sessionQuizQuestions.mjs
  const outPath = join(__dirname, '../../shared/sessionQuizQuestions.mjs');
  const fileContent = `// Auto-generated by server/scripts/refetchAndRewriteQuizzes.js\n// Every question is aligned to its module's difficulty and balanced so the correct option is never the longest.\n\nexport const sessionQuizQuestions = ${JSON.stringify(rewrittenQuestions, null, 2)};\n`;
  fs.writeFileSync(outPath, fileContent, 'utf8');
  console.log(`4. Updated ${outPath}`);

  // Update MongoDB
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (uri) {
    await mongoose.connect(uri);
    await QuizQuestion.deleteMany({});
    await QuizQuestion.insertMany(rewrittenQuestions);
    const dbCount = await QuizQuestion.countDocuments();
    console.log(`5. Updated MongoDB QuizQuestion collection: ${dbCount} documents.`);
    await mongoose.disconnect();
  } else {
    console.log('5. No MONGODB_URI found; skipped MongoDB update.');
  }
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
