const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Course = require('../models/Course');
const router = express.Router();

// Get user profile with progress
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('enrolledCourses')
      .select('-password');
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// Enroll in a course
router.post('/enroll/:courseId', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const user = req.user;
    if (user.enrolledCourses.includes(course._id)) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }

    user.enrolledCourses.push(course._id);
    await user.save();

    res.json({ message: 'Successfully enrolled in course' });
  } catch (error) {
    res.status(500).json({ message: 'Error enrolling in course' });
  }
});

// Mark module as completed
router.post('/complete-module/:courseId/:moduleId', auth, async (req, res) => {
  try {
    const { courseId, moduleId } = req.params;
    
    const user = req.user;
    const completedModule = {
      courseId,
      moduleId,
      completedAt: new Date()
    };

    user.completedModules.push(completedModule);
    await user.save();

    res.json({ message: 'Module marked as completed' });
  } catch (error) {
    res.status(500).json({ message: 'Error marking module as completed' });
  }
});

// Save quiz score
router.post('/quiz-score', auth, async (req, res) => {
  try {
    const { courseId, moduleId, score } = req.body;
    
    const user = req.user;
    const quizScore = {
      courseId,
      moduleId,
      score,
      completedAt: new Date()
    };

    user.quizScores.push(quizScore);
    await user.save();

    res.json({ message: 'Quiz score saved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error saving quiz score' });
  }
});

// Get learning progress
router.get('/progress', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('enrolledCourses')
      .select('-password');

    // Initialize progress with default values
    const progress = {
      totalCourses: user.enrolledCourses?.length || 0,
      completedModules: user.completedModules?.length || 0,
      quizzesTaken: user.quizScores?.length || 0,
      averageScore: 0,
      courseProgress: []
    };

    // Calculate average score if there are any quiz scores
    if (user.quizScores && user.quizScores.length > 0) {
      progress.averageScore = user.quizScores.reduce((acc, curr) => acc + curr.score, 0) / user.quizScores.length;
    }

    // Calculate course progress if there are any enrolled courses
    if (user.enrolledCourses && user.enrolledCourses.length > 0) {
      progress.courseProgress = await Promise.all(user.enrolledCourses.map(async (course) => {
        const totalModules = course.modules?.length || 0;
        const completedModules = user.completedModules?.filter(
          module => module.courseId.toString() === course._id.toString()
        ).length || 0;
        
        return {
          courseId: course._id,
          courseTitle: course.course_title,
          progress: totalModules > 0 ? (completedModules / totalModules) * 100 : 0,
          completedModules,
          totalModules
        };
      }));
    }

    res.json(progress);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching progress' });
  }
});

module.exports = router;