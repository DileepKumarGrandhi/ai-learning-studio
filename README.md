# AI Learning Studio 🚀

An AI-powered learning platform that transforms any topic into a complete learning experience with courses and interactive quizzes.

## Features ✨

- 🧠 **AI Course Generation**: Transform any topic into a structured course
- 📝 **Interactive Quizzes**: Auto-generated quizzes with instant feedback
- 📊 **Progress Tracking**: Visual progress indicators and learning streaks
- 🎯 **Achievement System**: Track and celebrate learning milestones
- 💫 **Modern UI**: Responsive design with smooth animations
- 🔐 **User Authentication**: Secure access with NextAuth.js

## Tech Stack 🛠️

### Frontend
- Next.js 15.5.4
- React
- Framer Motion
- Tailwind CSS
- Next-Auth

### Backend
- Node.js
- Express
- MongoDB
- Google's Gemini API

## Getting Started 🌟

### Prerequisites
- Node.js (v18 or higher)
- MongoDB
- Google Gemini API Key

### Installation

1. Clone the repository
```bash
git clone https://github.com/DileepKumarGrandhi/ai-learning-studio.git
cd ai-learning-studio
```

2. Install frontend dependencies
```bash
cd frontend
npm install
```

3. Install backend dependencies
```bash
cd ../backend
npm install
```

4. Set up environment variables

Frontend (.env.local):
```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret_key
```

Backend (.env):
```env
MONGODB_URI=your_mongodb_uri
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=your_jwt_secret
```

5. Start the development servers

Frontend:
```bash
npm run dev
```

Backend:
```bash
npm run dev
```

## Features in Development 🚧

- [ ] Real-time classroom quiz sessions
- [ ] PDF export functionality
- [ ] Teacher dashboard
- [ ] Advanced analytics
- [ ] Gamification features

## Contributing 🤝

Contributions, issues, and feature requests are welcome! Feel free to check [issues page](https://github.com/DileepKumarGrandhi/ai-learning-studio/issues).

## License 📄

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments 🙏

- Thanks to [Google's Gemini API](https://deepmind.google/technologies/gemini/) for powering our AI features
- [Next.js](https://nextjs.org/) team for the amazing framework
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
- [Framer Motion](https://www.framer.com/motion/) for the smooth animations