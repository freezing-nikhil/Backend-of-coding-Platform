# Coding Platform Backend Clone

A backend clone of a coding platform built for **hands-on learning**. The main goal of this project is to explore different tech stacks, understand how real-time data flows, and practice backend system design.

---

## **Tech Stack**

- **Node.js & Express.js** – Build APIs and handle requests
- **MongoDB** – Store users, problems, and submissions
- **Redis** – Manage tokens, cache AI interactions, and handle quick-access data
- **JWT & Bcrypt.js** – Authentication and password security
- **Axios** – Call external APIs (Judge0 for code execution)
- **Google Gemini AI** – Provide AI guidance for problems
- **Validator.js** – Ensure clean input
- **CORS & Cookie-parser** – Handle cross-origin requests and cookies

---

## **What This Project Does**

- User authentication: register, login, logout, token check
- Admin verification: only admins can create/update/delete problems
- Problem management: create, update, delete, fetch all or particular problems
- Submission system: run code, submit code, fetch results
- Rate limiter: prevents too many requests at once
- AI integration: AI suggestions for problems

---

## **Why We Use Certain Things**

- **Redis:** Quick-access storage for tokens, caching AI history, and blocked token handling  
- **Rate Limiter:** Limit how often a user can submit/run code to prevent overload  
- **Judge0 API:** Run and validate code without building a full compiler system  
- **Google Gemini API:** Practice integrating AI responses with backend  

---

## **Setup Instructions**

1. Clone the repo:

```bash
git clone <https://github.com/freezing-nikhil/Backend-of-coding-Platform.git>
cd backend
npm install



PORT=4000
DB=<mongodb-uri>
REDIS_HOST=<host>
REDIS_PORT=<port>
REDIS_PASSWORD=<password>
TOKEN=<jwt-secret>
GEMINI_API_KEY=<key>
NODE_ENV=development

npm start

