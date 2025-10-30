// File: backend/server.js (Final Version with Groq and Stricter Prompts)

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require("socket.io");
const Groq = require('groq-sdk');

const Course = require('./models/Course');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const port = process.env.PORT || 5001;

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB connected successfully."))
  .catch(err => console.error("MongoDB connection error:", err));

// =================================================================
// --- HTTP API Endpoints ---
// =================================================================

app.get('/api/courses', async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    console.error("Error fetching courses:", error);
    res.status(500).json({ error: "Failed to fetch courses." });
  }
});

app.delete('/api/courses/:id', async (req, res) => {
  try {
    const courseId = req.params.id;
    const deletedCourse = await Course.findByIdAndDelete(courseId);
    if (!deletedCourse) {
      return res.status(404).json({ message: "Course not found." });
    }
    res.json({ message: "Course deleted successfully." });
  } catch (error) {
    console.error("Error deleting course:", error);
    res.status(500).json({ error: "Failed to delete course." });
  }
});

app.post('/api/generate-course', async (req, res) => {
  try {
    const { topic } = req.body;
    console.log("✅ Received request to generate course for topic:", topic);

    const prompt = `
      You are a service that strictly returns a JSON object. Do not add explanations, markdown, or any text outside of the JSON structure.
      Your task is to generate a course outline about the topic: "${topic}".

      Respond with a single, valid JSON object that follows this exact structure:
      {
        "course_title": "string",
        "modules": [
          {
            "module_title": "string",
            "description": "string"
          }
        ]
      }

      For the given topic "${topic}", create a course with exactly 3 modules. Do not create API documentation. Generate the course content directly.
    `;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
    });

    let courseContent = response.choices[0].message.content;
    console.log("Raw AI response for course:", courseContent);

    const startIndex = courseContent.indexOf('{');
    const endIndex = courseContent.lastIndexOf('}');
    if (startIndex === -1 || endIndex === -1) {
      throw new Error("AI did not return a valid JSON object in its response.");
    }
    const jsonString = courseContent.substring(startIndex, endIndex + 1);
    const courseJson = JSON.parse(jsonString);
    
    const newCourse = new Course({
      course_title: courseJson.course_title,
      userInput: topic,
      modules: courseJson.modules,
    });
    const savedCourse = await newCourse.save();
    res.json(savedCourse);

  } catch (error) {
    console.error("❌ --- ERROR IN GENERATE COURSE --- ❌", error);
    res.status(500).json({ error: "Failed to generate course. Check server logs." });
  }
});

app.post('/api/generate-quiz', async (req, res) => {
  try {
    const { moduleTitle, moduleDescription, courseId, moduleIndex } = req.body;
    
    const prompt = `
      You are a service that strictly returns a JSON object. Do not add explanations, markdown, or any text outside of the JSON structure.
      Your task is to generate a quiz for a module titled "${moduleTitle}".

      Respond with a single, valid JSON object that follows this exact structure:
      {
        "questions": [
          {
            "questionText": "string",
            "options": [
              { "optionText": "string", "isCorrect": boolean },
              { "optionText": "string", "isCorrect": boolean },
              { "optionText": "string", "isCorrect": boolean },
              { "optionText": "string", "isCorrect": boolean }
            ]
          }
        ]
      }

      For the module "${moduleTitle}", create exactly 2 multiple-choice questions. Each question must have exactly 4 options, and only one option can have "isCorrect" set to true.
    `;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
    });

    let quizContent = response.choices[0].message.content;
    console.log("Raw AI response for quiz:", quizContent);

    const startIndex = quizContent.indexOf('{');
    const endIndex = quizContent.lastIndexOf('}');
    if (startIndex === -1 || endIndex === -1) {
      throw new Error("AI did not return a valid JSON object in its response.");
    }
    const jsonString = quizContent.substring(startIndex, endIndex + 1);
    const quizJson = JSON.parse(jsonString);
    
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ error: "Course not found." });
    }
    course.modules[moduleIndex].quiz = quizJson.questions;
    const updatedCourse = await course.save();
    res.json(updatedCourse);
    
  } catch (error)
 {
    console.error("❌ --- ERROR IN GENERATE QUIZ --- ❌", error);
    res.status(500).json({ error: "Failed to generate quiz. Check server logs." });
  }
});

// =================================================================
// --- REAL-TIME QUIZ LOGIC WITH SOCKET.IO ---
// =================================================================
const quizSessions = {};
io.on('connection', (socket) => {
  console.log('✅ A user connected with socket ID:', socket.id);
  
  socket.on('host:create-session', ({ quiz, moduleTitle }) => {
    const sessionCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    quizSessions[sessionCode] = {
      hostId: socket.id, quiz, moduleTitle, players: [], state: 'lobby', currentQuestionIndex: 0, answers: {},
    };
    socket.join(sessionCode);
    socket.emit('session:created', { sessionCode, players: [] });
  });

  socket.on('player:join-session', ({ sessionCode, playerName }) => {
    const session = quizSessions[sessionCode];
    if (session) {
      const newPlayer = { id: socket.id, name: playerName, score: 0 };
      session.players.push(newPlayer);
      socket.join(sessionCode);
      socket.emit('session:joined', { success: true, session });
      io.to(sessionCode).emit('update:players', session.players);
    } else {
      socket.emit('session:joined', { success: false, message: 'Session not found.' });
    }
  });
  
  socket.on('host:start-quiz', (sessionCode) => {
    const session = quizSessions[sessionCode];
    if (session && session.hostId === socket.id) {
      session.state = 'active';
      const firstQuestion = session.quiz[0];
      const questionForPlayers = {
        questionText: firstQuestion.questionText,
        options: firstQuestion.options.map(opt => ({ optionText: opt.optionText })),
      };
      io.to(sessionCode).emit('quiz:start', questionForPlayers);
    }
  });

  socket.on('player:submit-answer', ({ sessionCode, answerIndex }) => {
    const session = quizSessions[sessionCode];
    if (session && session.state === 'active') {
      const question = session.quiz[session.currentQuestionIndex];
      const isCorrect = question.options[answerIndex].isCorrect;
      const player = session.players.find(p => p.id === socket.id);
      if (player) {
        if (isCorrect) { player.score += 10; }
        session.answers[socket.id] = true;
      }
      if (Object.keys(session.answers).length === session.players.length) {
        session.currentQuestionIndex++;
        session.answers = {};
        if (session.currentQuestionIndex < session.quiz.length) {
          const nextQuestion = session.quiz[session.currentQuestionIndex];
          const questionForPlayers = {
            questionText: nextQuestion.questionText,
            options: nextQuestion.options.map(opt => ({ optionText: opt.optionText })),
          };
          io.to(sessionCode).emit('quiz:next-question', { question: questionForPlayers, leaderboard: session.players });
        } else {
          session.state = 'finished';
          io.to(sessionCode).emit('quiz:end', { leaderboard: session.players });
        }
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ A user disconnected:', socket.id);
  });
});

server.listen(port, () => {
  console.log(`🚀 Server with Groq & Socket.IO is running on http://localhost:${port}`);
});