import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { User, Course, Enrollment, QuizAttempt, ChatMessage, Certificate, Category } from './models.js';
import { protect, authorize } from './middleware.js';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  console.error('JWT_SECRET is required. Set it in server/.env (see .env.example).');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL?.split(',') || true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const signToken = (user) => jwt.sign({ id: user._id }, jwtSecret, { expiresIn: '7d' });
const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role, status: user.status, avatar: user.avatar });

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
    const safeRole = ['student', 'instructor'].includes(role) ? role : 'student';
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: safeRole });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password' });
  if (user.status === 'blocked') return res.status(403).json({ message: 'Account is blocked' });
  res.json({ token: signToken(user), user: publicUser(user) });
});
app.get('/api/auth/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

app.get('/api/courses', async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { status: 'published' };
  if (req.query.category) filter.category = req.query.category;
  const courses = await Course.find(filter).populate('instructor', 'name').sort({ createdAt: -1 });
  res.json({ courses });
});
app.get('/api/instructor/courses', protect, authorize('instructor', 'admin'), async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
  const courses = await Course.find(filter).populate('instructor', 'name').sort({ createdAt: -1 });
  const enrollmentCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courses.map((course) => course._id) } } },
    { $group: { _id: '$course', count: { $sum: 1 } } }
  ]);
  const countByCourse = new Map(enrollmentCounts.map(({ _id, count }) => [String(_id), count]));
  res.json({
    courses: courses.map((course) => ({
      ...course.toObject(),
      enrollmentCount: countByCourse.get(String(course._id)) || 0
    }))
  });
});
app.get('/api/courses/:id', async (req, res) => {
  const course = await Course.findById(req.params.id).populate('instructor', 'name');
  if (!course) return res.status(404).json({ message: 'Course not found' });
  res.json({ course });
});
app.post('/api/courses', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.create({ ...req.body, instructor: req.user._id });
  res.status(201).json({ course });
});
app.put('/api/courses/:id', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'You can only edit your own courses' });
  Object.assign(course, req.body);
  await course.save();
  res.json({ course });
});
app.delete('/api/courses/:id', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });
  await course.deleteOne();
  res.json({ message: 'Course deleted' });
});

app.post('/api/courses/:id/modules', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'You can only edit your own courses' });
  if (!req.body.title) return res.status(400).json({ message: 'Module title is required' });
  course.modules.push({ title: req.body.title, order: req.body.order ?? course.modules.length, lessons: [] });
  await course.save();
  res.status(201).json({ module: course.modules.at(-1) });
});

app.post('/api/courses/:id/modules/:moduleId/lessons', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'You can only edit your own courses' });
  const module = course.modules.id(req.params.moduleId);
  if (!module) return res.status(404).json({ message: 'Module not found' });
  if (!req.body.title) return res.status(400).json({ message: 'Lesson title is required' });
  module.lessons.push(req.body);
  await course.save();
  res.status(201).json({ lesson: module.lessons.at(-1) });
});

app.post('/api/courses/:id/uploads', protect, authorize('instructor', 'admin'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return res.status(503).json({ message: 'Cloudinary credentials are not configured' });
  }
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: 'ai-lms', resource_type: 'auto' }, (error, uploadResult) => error ? reject(error) : resolve(uploadResult));
    stream.end(req.file.buffer);
  });
  res.status(201).json({ url: result.secure_url, publicId: result.public_id, resourceType: result.resource_type });
});

app.post('/api/enrollments', protect, authorize('student'), async (req, res) => {
  const course = await Course.findById(req.body.courseId);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  const enrollment = await Enrollment.findOneAndUpdate({ student: req.user._id, course: course._id }, { student: req.user._id, course: course._id }, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.status(201).json({ enrollment });
});
app.get('/api/enrollments/my', protect, authorize('student'), async (req, res) => {
  res.json({ enrollments: await Enrollment.find({ student: req.user._id }).populate('course') });
});
app.get('/api/instructor/enrollments/:courseId', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });
  const enrollments = await Enrollment.find({ course: course._id }).populate('student', 'name email avatar');
  res.json({ enrollments });
});
app.put('/api/progress/:courseId', protect, authorize('student'), async (req, res) => {
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId }).populate('course');
  if (!enrollment) return res.status(404).json({ message: 'Not enrolled in this course' });
  const { lessonId } = req.body;
  if (lessonId && !enrollment.completedLessons.map(String).includes(String(lessonId))) enrollment.completedLessons.push(lessonId);
  const total = enrollment.course.modules.reduce((sum, module) => sum + module.lessons.length, 0);
  enrollment.percentage = total ? Math.round(enrollment.completedLessons.length / total * 100) : 0;
  enrollment.lastLesson = lessonId || enrollment.lastLesson;
  if (enrollment.percentage >= 100) enrollment.completionStatus = 'completed';
  await enrollment.save();
  res.json({ enrollment });
});

app.post('/api/quizzes/:id/attempt', protect, authorize('student'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  const questions = course.quiz?.questions || [];
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  let correct = 0;
  questions.forEach((question, index) => { if (Number(answers[index]) === question.correctAnswer) correct++; });
  const score = questions.length ? Math.round(correct / questions.length * 100) : 0;
  const attempt = await QuizAttempt.create({ student: req.user._id, course: course._id, answers, score, passed: score >= 70 });
  res.status(201).json({ attempt: { score, passed: attempt.passed, correct, total: questions.length } });
});
app.post('/api/courses/:id/quizzes', protect, authorize('instructor', 'admin'), async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (req.user.role !== 'admin' && !course.instructor.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });
  const questions = req.body.questions;
  if (!Array.isArray(questions) || !questions.length) return res.status(400).json({ message: 'At least one quiz question is required' });
  if (questions.some((question) => !question.prompt || !Array.isArray(question.options) || question.options.length < 2 || !Number.isInteger(question.correctAnswer))) {
    return res.status(400).json({ message: 'Each question needs a prompt, at least two options, and a correct answer index' });
  }
  course.quiz = { title: req.body.title || 'Knowledge check', questions };
  await course.save();
  res.status(201).json({ quiz: course.quiz });
});
app.get('/api/quizzes/:id/attempts', protect, authorize('student'), async (req, res) => {
  const attempts = await QuizAttempt.find({ student: req.user._id, course: req.params.id }).sort({ createdAt: -1 });
  res.json({ attempts });
});

app.post('/api/certificates/:courseId', protect, authorize('student'), async (req, res) => {
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });
  if (!enrollment) return res.status(404).json({ message: 'Not enrolled in this course' });
  if (enrollment.completionStatus !== 'completed') return res.status(409).json({ message: 'Complete all course lessons before requesting a certificate' });
  const certificate = await Certificate.findOneAndUpdate(
    { student: req.user._id, course: req.params.courseId },
    { student: req.user._id, course: req.params.courseId, certificateId: `AI-LMS-${crypto.randomBytes(6).toString('hex').toUpperCase()}` },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ certificate });
});
app.get('/api/certificates/my', protect, authorize('student'), async (req, res) => {
  const certificates = await Certificate.find({ student: req.user._id }).populate('course', 'title');
  res.json({ certificates });
});

app.get('/api/ai/history', protect, async (req, res) => {
  const filter = { student: req.user._id };
  if (req.query.courseId) filter.course = req.query.courseId;
  res.json({ messages: await ChatMessage.find(filter).sort({ createdAt: 1 }).limit(100) });
});
app.post('/api/ai/chat', protect, async (req, res) => {
  const { message, courseId } = req.body;
  if (!message) return res.status(400).json({ message: 'Message is required' });
  const course = courseId ? await Course.findById(courseId).select('title description modules') : null;
  let answer;
  if (process.env.AI_API_KEY) {
    const lessonContext = course?.modules?.flatMap((module) => module.lessons?.map((lesson) => lesson.title)).filter(Boolean).join(', ');
    const systemPrompt = [
      'You are an educational learning assistant inside an LMS.',
      'Explain concepts clearly for the student level.',
      'Use examples and suggest study steps.',
      'Do not invent course facts. When context is unavailable, state that.',
      course ? `Course: ${course.title}. Description: ${course.description || 'Not provided'}. Lessons: ${lessonContext || 'Not provided'}.` : 'No specific course context is available.'
    ].join('\n');
    const aiResponse = await fetch(process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.AI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: message }],
        temperature: 0.5
      })
    });
    if (!aiResponse.ok) {
      const providerError = await aiResponse.text();
      return res.status(502).json({ message: 'AI provider request failed', detail: providerError.slice(0, 300) });
    }
    const aiData = await aiResponse.json();
    answer = aiData.choices?.[0]?.message?.content?.trim();
    if (!answer) return res.status(502).json({ message: 'AI provider returned an empty response' });
  } else {
    const context = course ? `For ${course.title}: ` : '';
    answer = `${context}${message}\n\nStart with the core concept, break it into a beginner-friendly example, then practice with one short exercise.`;
  }
  await ChatMessage.create({ student: req.user._id, course: course?._id, message, role: 'user' });
  await ChatMessage.create({ student: req.user._id, course: course?._id, message: answer, role: 'assistant' });
  res.json({ answer });
});

app.get('/api/admin/users', protect, authorize('admin'), async (_req, res) => res.json({ users: await User.find().sort({ createdAt: -1 }) }));
app.put('/api/admin/users/:id', protect, authorize('admin'), async (req, res) => {
  const updates = {};
  if (['student', 'instructor', 'admin'].includes(req.body.role)) updates.role = req.body.role;
  if (['active', 'blocked'].includes(req.body.status)) updates.status = req.body.status;
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: publicUser(user) });
});
app.get('/api/admin/stats', protect, authorize('admin'), async (_req, res) => res.json({ users: await User.countDocuments(), courses: await Course.countDocuments(), enrollments: await Enrollment.countDocuments() }));
app.get('/api/categories', async (_req, res) => res.json({ categories: await Category.find().sort({ name: 1 }) }));
app.post('/api/admin/categories', protect, authorize('admin'), async (req, res) => {
  if (!req.body.name) return res.status(400).json({ message: 'Category name is required' });
  const category = await Category.findOneAndUpdate({ name: req.body.name.trim() }, { name: req.body.name.trim(), description: req.body.description || '' }, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.status(201).json({ category });
});
app.delete('/api/admin/categories/:id', protect, authorize('admin'), async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  res.json({ message: 'Category deleted' });
});
app.use((req, res) => res.status(404).json({ message: 'API route not found' }));

const port = process.env.SERVER_PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_lms')
  .then(() => app.listen(port, () => console.log(`AI-LMS API running on port ${port}`)))
  .catch((error) => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
