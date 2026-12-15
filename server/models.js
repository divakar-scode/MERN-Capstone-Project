import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student' },
  status: { type: String, enum: ['active', 'blocked'], default: 'active' },
  avatar: String
}, { timestamps: true });

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: String,
  videoUrl: String,
  resourceUrl: String,
  duration: { type: Number, default: 10 },
  order: { type: Number, default: 0 }
});
const moduleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  order: { type: Number, default: 0 },
  lessons: [lessonSchema]
});
const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  thumbnail: String,
  category: { type: String, default: 'General' },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  price: { type: Number, default: 0 },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  modules: [moduleSchema],
  quiz: {
    title: { type: String, default: 'Knowledge check' },
    questions: [{
      prompt: String,
      options: [String],
      correctAnswer: { type: Number, default: 0 }
    }]
  }
}, { timestamps: true });
const enrollmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  completedLessons: [{ type: mongoose.Schema.Types.Mixed }],
  percentage: { type: Number, default: 0 },
  completionStatus: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
  lastLesson: String
}, { timestamps: true });
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
const quizAttemptSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  answers: [Number],
  score: Number,
  passed: Boolean
}, { timestamps: true });
const chatSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  message: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant'], required: true }
}, { timestamps: true });

const certificateSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  certificateId: { type: String, required: true, unique: true },
  issuedAt: { type: Date, default: Date.now }
});
certificateSchema.index({ student: 1, course: 1 }, { unique: true });

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: String
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const Course = mongoose.model('Course', courseSchema);
export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
export const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);
export const ChatMessage = mongoose.model('ChatMessage', chatSchema);
export const Certificate = mongoose.model('Certificate', certificateSchema);
export const Category = mongoose.model('Category', categorySchema);
