const express = require('express');
const router = express.Router();
const Course = require('../models/Course');
const auth = require('../middleware/auth');

router.get('/progress', auth, async (req, res) => {
  try {
    // Get all courses for the user
    const courses = await Course.find({ userId: req.user.id });

    // Calculate overall progress statistics
    const totalCourses = courses.length;
    let completedModules = 0;
    let totalQuizScores = 0;
    let totalQuizzes = 0;
    const recentAchievements = [];
    const last7Days = Array(7).fill(false);

    courses.forEach(course => {
      course.modules.forEach(module => {
        if (module.completed) {
          completedModules++;

          // Check if completion was in the last 7 days
          if (module.lastAccessed) {
            const daysAgo = Math.floor((Date.now() - new Date(module.lastAccessed)) / (1000 * 60 * 60 * 24));
            if (daysAgo < 7) {
              last7Days[daysAgo] = true;
            }
          }

          // Add to achievements if completed recently
          if (module.lastAccessed && 
              new Date(module.lastAccessed) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
            recentAchievements.push({
              id: module._id,
              emoji: '🎓',
              title: `Completed ${module.title}`,
              description: `In ${course.title}`,
              date: module.lastAccessed
            });
          }
        }

        if (module.score !== undefined) {
          totalQuizScores += module.score;
          totalQuizzes++;

          // Add quiz achievements
          if (module.lastQuizAttempt && 
              new Date(module.lastQuizAttempt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
            recentAchievements.push({
              id: `${module._id}_quiz`,
              emoji: '🎯',
              title: `Scored ${module.score}% in Quiz`,
              description: `${module.title} - ${course.title}`,
              date: module.lastQuizAttempt
            });
          }
        }
      });
    });

    // Calculate current streak
    let currentStreak = 0;
    for (let i = 0; i < last7Days.length; i++) {
      if (last7Days[i]) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Sort achievements by date
    recentAchievements.sort((a, b) => new Date(b.date) - new Date(a.date));

    const progressData = {
      totalCourses,
      completedModules,
      averageScore: totalQuizzes > 0 ? Math.round(totalQuizScores / totalQuizzes) : 0,
      recentAchievements: recentAchievements.slice(0, 5),
      currentStreak,
      streakData: last7Days.map(day => ({ active: day }))
    };

    res.json(progressData);
  } catch (error) {
    console.error('Error fetching progress:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;