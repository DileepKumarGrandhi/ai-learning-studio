const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const auth = require('../middleware/auth');

// Get a specific course
router.get('/:courseId', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if the user has access to this course
    if (course.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(course);
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark a module as complete
router.post('/:courseId/modules/:moduleIndex/complete', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if the user has access to this course
    if (course.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const moduleIndex = parseInt(req.params.moduleIndex);
    if (moduleIndex < 0 || moduleIndex >= course.modules.length) {
      return res.status(400).json({ message: 'Invalid module index' });
    }

    // Mark the module as complete and set lastAccessed
    course.modules[moduleIndex].completed = true;
    course.modules[moduleIndex].lastAccessed = new Date();
    
    await course.save();

    res.json({ message: 'Module marked as complete' });
  } catch (error) {
    console.error('Error marking module as complete:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit quiz answers for a module
router.post('/:courseId/modules/:moduleIndex/quiz', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Check if the user has access to this course
    if (course.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const moduleIndex = parseInt(req.params.moduleIndex);
    if (moduleIndex < 0 || moduleIndex >= course.modules.length) {
      return res.status(400).json({ message: 'Invalid module index' });
    }

    const { answers } = req.body;
    const module = course.modules[moduleIndex];
    
    // Calculate score
    let correctAnswers = 0;
    answers.forEach((answer, index) => {
      if (index < module.quiz.length && answer === module.quiz[index].correctAnswer) {
        correctAnswers++;
      }
    });

    const score = Math.round((correctAnswers / module.quiz.length) * 100);

    // Update module with quiz results
    module.score = score;
    module.lastQuizAttempt = new Date();
    
    await course.save();

    res.json({ 
      score,
      correctAnswers,
      total: module.quiz.length
    });
  } catch (error) {
    console.error('Error submitting quiz:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;