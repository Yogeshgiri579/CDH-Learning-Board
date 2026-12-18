import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { QuizQuestion } from '../models/Quiz.js';

dotenv.config({ path: 'server/.env' });
await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);

await QuizQuestion.updateMany({ moduleId: { $in: ['m1', 'm2'] } }, { $set: { difficulty: 'Beginner' } });
await QuizQuestion.updateMany({ moduleId: { $in: ['m3', 'm4', 'm5', 'm6'] } }, { $set: { difficulty: 'Intermediate' } });
await QuizQuestion.updateMany({ moduleId: { $in: ['m7', 'm8', 'm9', 'm10'] } }, { $set: { difficulty: 'Advanced' } });

const counts = await QuizQuestion.aggregate([{ $group: { _id: '$difficulty', count: { $sum: 1 } } }]);
console.log('Updated counts:', counts);
await mongoose.disconnect();
