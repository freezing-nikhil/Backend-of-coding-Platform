# 💻 Online Coding Platform

A full-stack online coding platform that enables users to solve programming problems with real-time code execution, automated test case validation, and AI-assisted problem solving. The platform features secure role-based authentication, an admin dashboard for problem management, Redis-powered caching, and submission rate limiting for scalability and security.

> **Note:** This project is built for educational purposes.

---

# 🚀 Features

## 👤 User

- User registration and login
- Secure JWT authentication
- Solve coding problems online
- Real-time code execution using Judge0
- Automated test case validation
- View solved and unsolved problems
- Search problems by title
- AI-powered contextual assistance for each problem
- Secure logout

## 🛠️ Admin

- Admin registration and login
- Create coding problems
- Update existing problems
- Delete problems
- Add and manage test cases
- Maintain reference solutions

## ⚙️ System

- Role-Based Access Control (RBAC)
- JWT authentication with HTTP-only cookies
- Redis-backed session management
- Redis caching for AI conversations
- Submission rate limiting using Redis
- RESTful API architecture
- Responsive user interface

---

# 🛠️ Tech Stack

### Backend

- Node.js
- Express.js

### Database

- MongoDB
- Mongoose

### Authentication & Security

- JWT
- HTTP-only Cookies
- bcrypt.js
- Role-Based Access Control (RBAC)

### Caching & Performance

- Redis
- Redis Rate Limiting

### Code Execution

- Judge0 API

### AI Integration

- Gemini API

### Tools

- Git
- GitHub
- Postman

---

# 🏗️ Architecture

```
Client (React + Redux)
        │
        ▼
Node.js + Express API
        │
 ┌──────┼────────┐
 ▼      ▼        ▼
MongoDB Redis  Judge0 API
        │
        ▼
    Gemini API
```

# ⚙️ Installation

## Clone Repository

```bash
git clone https://github.com/your-username/online-coding-platform.git

cd online-coding-platform
```

---

## Install Dependencies



### Server

```bash
cd backend
npm install
```

---

## Environment Variables

Create a `.env` file inside the server directory.

```env
PORT=

MONGO_URI=

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=

REDIS_URL=

JUDGE0_API_URL=
JUDGE0_API_KEY=

GEMINI_API_KEY=
```

---

## Start Development

### Backend

```bash
npm run dev
```
---

# 🔐 Security Features

- JWT Authentication
- Role-Based Access Control (RBAC)
- Password Hashing using bcrypt
- HTTP-only Cookies
- Redis Session Storage
- API Rate Limiting
- Protected Routes

---

# ⚡ Key Highlights

- Judge0-powered code compilation and execution
- Automatic hidden test case evaluation
- Admin problem management system
- AI-assisted coding support
- Redis-backed temporary AI chat cache
- Fast problem search and filtering
- Scalable REST API architecture

---

# 🚀 Future Improvements

- Contest Mode
- Code Execution History
- Leaderboard
- Code Templates
- Editorial Solutions
- Discussion Forum
- Email Verification
- Docker Deployment
- Kubernetes Deployment
- CI/CD Pipeline

---

# 👨‍💻 Author

**Nikhil Sangale**

- GitHub: https://github.com/freezing-nikhil
- LinkedIn: https://linkedin.com/in/nikhil-sangale-7b7896325/

---

# 📄 License

This project is licensed for educational purposes only.

---

⭐ If you found this project useful, consider giving it a **Star** on GitHub.
