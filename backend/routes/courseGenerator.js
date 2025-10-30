const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Course = require('../models/Course');
const auth = require('../middleware/auth');

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

router.post('/generate', auth, async (req, res) => {
  try {
    const { topic, difficulty, duration } = req.body;
    const userId = req.user.id;

    // Generate course structure using Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const prompt = `Generate a detailed course structure for teaching "${topic}". 
    Difficulty level: ${difficulty}
    Duration: ${duration}
    
    Please provide the response in the following JSON format:
    {
      "title": "Course title",
      "description": "Brief course description",
      "objectives": ["objective1", "objective2", ...],
      "prerequisites": ["prerequisite1", "prerequisite2", ...],
      "modules": [
        {
          "title": "Module title",
          "description": "Module description",
          "duration": "Estimated time in minutes",
          "content": ["Key point 1", "Key point 2", ...],
          "quiz": [
            {
              "question": "Question text",
              "options": ["option1", "option2", "option3", "option4"],
              "correctAnswer": "Correct option index (0-3)",
              "explanation": "Why this is the correct answer"
            }
          ]
        }
      ]
    }`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const courseStructure = JSON.parse(response.text());

    // Create course in database
    const course = new Course({
      userId,
      ...courseStructure,
      difficulty,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await course.save();

    res.json({
      message: 'Course generated successfully',
      courseId: course._id,
      course: courseStructure
    });
  } catch (error) {
    console.error('Error generating course:', error);
    res.status(500).json({ message: 'Failed to generate course' });
  }
});

module.exports = router;