import mongoose from "mongoose";
import { createClient } from "redis";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jsonwebtoken from "jsonwebtoken";
import validator from "validator";
import axios from "axios";
import Problem from "../models/problem.js";
import Submission from "../models/SubmissionSchema.js";
import { GoogleGenerativeAI } from "@google/generative-ai";


const MAX_REQUESTS = 60;
const COOLDOWN_MS = 15 * 1000;   
const TTL_SECONDS = 60 * 60;  

const client = createClient({
    username: 'default',
    password: process.env.REDIS_PASSWORD,
    socket: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT
    }
});

client.on("error", (err) => {
  console.log("Redis Client Error:", err);
});

async function main() {
  try {
    await mongoose.connect(process.env.DB);
    await client.connect();
    console.log("MongoDB & Redis connected");
  } catch (error) {
    console.log("Database / Redis Connection Failed:", error);
    throw error;
  }
}

function Validator_function(data) {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body");
  }

  const mandatoryFields = ["firstName", "emailId", "password"];

  for (let field of mandatoryFields) {
    if (!data[field]) {
      throw new Error("Some Field Missing");
    }
  }

  if (!validator.isEmail(data.emailId)) {
    throw new Error("Invalid Email");
  }

  const isStrong = validator.isStrongPassword(data.password, {
    minLength: 6,
    minLowercase: 1,
    minUppercase: 0,
    minNumbers: 1,
    minSymbols: 0,
  });

  if (!isStrong) {
    throw new Error(
      "Password must be at least 6 characters and contain a number"
    );
  }

  return true;
}

async function register(req, res) {
  try {
    Validator_function(req.body);

    const { emailId, password } = req.body;

    const existingUser = await User.findOne({ emailId });
    if (existingUser) {
      return res.status(409).send("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    req.body.password = hashedPassword;
    req.body.role = "user";

    const user = await User.create(req.body);

    const token = jsonwebtoken.sign(
      {
        _id: user._id,
        emailId: user.emailId,
        role: user.role,
      },
      process.env.TOKEN,
      { expiresIn: "1h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 60 * 60 * 1000,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });
     const reply = {
      firstName:user.firstName,
      emailId:user.emailId,
      _id:user._id
    }


    return res.status(201).json({
      user:reply,
      message:"Resigster Successfully"
    })
  } catch (err) {
    return res.status(400).send("Error: " + err.message);
  }
}

async function login(req, res) {
  try {
    const { emailId, password } = req.body;

    if (!emailId || !password) {
      return res.status(400).send("Invalid Credentials");
    }

    const user = await User.findOne({ emailId });
    if (!user) {
      return res.status(404).send("User Not Found");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).send("Invalid Credentials");
    }
    const reply = {
      firstName:user.firstName,
      emailId:user.emailId,
      _id:user._id
    }

    const token = jsonwebtoken.sign(
      {
        _id: user._id,
        emailId: user.emailId,
        role: user.role,
      },
      process.env.TOKEN,
      { expiresIn: "1h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 60 * 60 * 1000,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });

    return res.status(200).json({
      user:reply,
      message:"Loggin Successfully"
    })
  } catch (err) {
    return res.status(500).send(err.message);
  }
}

async function TokenValidation(req, res, next) {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ message: "Token missing" });
    }

    const payload = jsonwebtoken.verify(token, process.env.TOKEN);
    const user = await User.findById(payload._id);

    if (!user) {
      return res.status(404).json({ message: "User does not exist" });
    }

    const isBlocked = await client.exists(`token:${token}`);
    if (isBlocked) {
      return res.status(401).json({ message: "Token is blocked" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: error.message });
  }
}

async function logout(req, res) {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return res.status(400).send("Token missing");
    }

    const payload = jsonwebtoken.decode(token);
    if (!payload || !payload.exp) {
      return res.status(400).send("Invalid token");
    }

    const ttl = payload.exp - Math.floor(Date.now() / 1000);
    if (ttl > 0) {
      await client.set(`token:${token}`, "blocked", { EX: ttl });
    }

    res.clearCookie("token", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });

    return res.status(200).send("Logged Out Successfully");
  } catch (err) {
    return res.status(500).send(err.message);
  }
}

async function delete_the_profile(req, res) {
  try {
    await User.findByIdAndDelete(req.user._id);
    return res.status(200).send("Profile deleted successfully");
  } catch (err) {
    return res.status(500).send("Error: " + err.message);
  }
}

function adminVerification(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    if (req.user.role !== "admin") {
      return res.status(403).send("Admin access only");
    }

    next();
  } catch (err) {
    return res.status(500).send(err.message);
  }
}

async function Admin_Registration(req, res) {
  try {
    Validator_function(req.body);

    const { emailId, password } = req.body;

    const existingUser = await User.findOne({ emailId });
    if (existingUser) {
      return res.status(409).send("User already exists");
    }

    const hashedPass = await bcrypt.hash(password, 10);

    req.body.password = hashedPass;
    req.body.role = "admin";

    const user = await User.create(req.body);

    const token = jsonwebtoken.sign(
      {
        _id: user._id,
        role: user.role,
        emailId: user.emailId,
      },
      process.env.TOKEN,
      { expiresIn: "1h" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 60 * 60 * 1000,
    });

    return res.status(201).send("User Registered Successfully");
  } catch (err) {
    return res.status(400).send("Error: " + err.message);
  }
}

function getlanguageID(lang){
    const language = {
        "c++": 54,
        "java": 62,
        "javascript": 63
    };
    return language[lang.toLowerCase()];
}

async function createtheproblem(req, res) {
  try {
    const {
      title,
      description,
      difficulty,
      tags,
      VisibleTestCases,
      HiddenTestCases,
      startCode,
      ProblemCreater,
      refreencesolution,
    } = req.body;

    for (const { language, InitialCode } of refreencesolution) {
      const languageId = getlanguageID(language);

      const submissions = VisibleTestCases.map((testcase) => ({
        source_code: InitialCode,
        language_id: languageId,
        stdin: testcase.input,
        expected_output: testcase.output,
      }));


      const submitResult = await submitBatch(submissions);
      const tokens = submitResult.tokens;

      const results = await submitToken(tokens);

      for (const result of results) {
        if (result.status.id !== 3) {
          return res.status(400).json({
            message: "Reference solution failed",
            status: result.status,
          });
        }
      }
    }
    const problem = await Problem.create({
      title,
      description,
      difficulty,
      tags,
      VisibleTestCases,
      HiddenTestCases,
      startCode,
      ProblemCreater,
      refreencesolution,
    });

    res.status(201).json(problem);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
}

async function submitBatch(y) {
  const options = {
    method: "POST",
    url: "https://judge0-ce.p.rapidapi.com/submissions/batch",
    params: {
      base64_encoded: "false",
    },
    headers: {
      "x-rapidapi-key": process.env.JUDGE0KEY,
      "x-rapidapi-host": "judge0-ce.p.rapidapi.com",
      "Content-Type": "application/json",
    },
    data: {
      submissions: y,
    },
  };

  try {
    const response = await axios.request(options);
    return response.data;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

function waiting(time) {
  return new Promise((resolve) => {
    setTimeout(resolve, time);
  });
}

async function submitToken(tokens) {

  const options = {
    method: "GET",
    url: "https://judge0-ce.p.rapidapi.com/submissions/batch",
    params: {
      tokens: tokens.join(","),
      base64_encoded: "false",
      fields: "*"
    },
    headers: {
      "x-rapidapi-key": process.env.JUDGE0KEY,
      "x-rapidapi-host": "judge0-ce.p.rapidapi.com"
    }
  };

  async function fetchData() {
    try {
      const response = await axios.request(options);
      return response.data;
    } catch (error) {
      console.error("Judge0 fetch error:", error);
      throw error;
    }
  }

  while (true) {
    const result = await fetchData();

    if (!result || !result.submissions) {
      await waiting(1000);
      continue;
    }

    const isResultObtained = result.submissions.every(
      (r) => r.status_id > 2
    );

    if (isResultObtained) {
      return result.submissions;
    }

    await waiting(1000);
  }
}

async function Update_The_problem(req,res) {
    const {id} = req.params;
    const {
      title,
      description,
      difficulty,
      tags,
      VisibleTestCases,
      HiddenTestCases,
      startCode,
      refreencesolution,
    } = req.body;
 
    try {
        if(!id){
           return res.status(400).send("Invalid Id Field");
        }
        const DSA_Problem = await Problem.findById(id);
        if(!DSA_Problem){
            return res.status(404).send("Id is not persent in Database");
        }

        for (const { language, InitialCode } of refreencesolution) {
          const languageId = getlanguageID(language);

          const submissions = VisibleTestCases.map((testcase) => ({
            source_code: InitialCode,
            language_id: languageId,
            stdin: testcase.input,
            expected_output: testcase.output,
          }));

          const submitResult = await submitBatch(submissions);
          const tokens = submitResult.tokens;
          const results = await submitToken(tokens);

          for (const result of results) {
            if (result.status.id !== 3) {
              return res.status(400).json({
                message: "Reference solution failed",
                status: result.status,
              });
            }
          }
        } 

        const Update_problem = await Problem.findByIdAndUpdate(
          id,
          { ...req.body },
          { runValidators:true, new:true }
        );

        res.status(200).send(Update_problem);
  }
    catch (err) {
        res.status(400).send("Error: "+err)
    }
}

async function Delete_The_Problem(req, res) {
  const { id } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid Problem ID" });
    }

    const deletedProblem = await Problem.findByIdAndDelete(id);

    if (!deletedProblem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(200).json({ message: "Problem deleted successfully" });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Internal Server Error",
      error: err.message
    });
  }
}

async function Get_All_Problems(req, res) {
    try {
        const get_problem = await Problem.find({}).select('title difficulty').lean();
        if (get_problem.length === 0) {
            return res.status(404).send("No problems found");
        }
        return res.status(200).send(get_problem);
    } catch (err) {
        return res.status(500).send("Server error: " + err.message);
    }
}

async function Get_Perticular_Problem(req, res) {
    const { id } = req.params;

    if (!id) {
        return res.status(400).json({ error: "Problem ID is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid problem ID" });
    }

    try {
        const get_problem = await Problem.findById(id)
            .select('title description difficulty tags VisibleTestCases startCode referenceSolution')
            .lean();

        if (!get_problem) {
            return res.status(404).json({ error: "Problem not found" });
        }

        return res.status(200).json(get_problem);
    } catch (err) {
        return res.status(500).json({ error: "Server error: " + err.message });
    }
}

async function submit_the_problem(req,res) {
    try {
        const userId = req.user._id;
        const problemId = req.params.id;
        const {code , language} = req.body;

        if(!userId || !code || !problemId || !language){
            return res.status(400).send("Some Field Missing");
        }
        const problem = await Problem.findById(problemId);
        const submittedResult = await Submission.create({
            userId,
            problem,
            code,
            language,
            status:'pending',
            testCasesTotal:Problem.HiddenTestCases.length

        })
        const language_id_get = getlanguageID(language);


    const submission_array_for_judge0 = Problem.HiddenTestCases.map((testcase) => ({
    source_code: code,
    language_id: language_id_get,
    stdin: testcase.input,
    expected_output: testcase.output
    }));

    const submit_1st_result = await submitBatch(submission_array_for_judge0);
    const tokens = submit_1st_result.tokens;
    const testResult = await submitToken(tokens);


    
    let testCasesPaased = 0;
    let runtime = 0;
    let memory = 0;
    let status = 'accepted';
    let errorMessage = null;

    for(const test of testResult){
        if(test.status_id==3){
            testCasesPaased++;
            runtime = runtime + parseFloat(test.time)
            memory = Math.max(memory , test.memory)
        }
        else{
            if(test.status_id==4){
                status='error'
                errorMessage = test.stderr
                break
            }
            else{
                status='wrong'
                errorMessage=test.stderr
                break
            }
        }
    }

    submittedResult.status = status;
    submittedResult.testCasesPassed = testCasesPaased;
    submittedResult.errorMessage = errorMessage;
    submittedResult.runtime = runtime;
    submittedResult.memory = memory;
    await submittedResult.save();
    if(!req.user.problemSolved.includes(problemId) && status=='accepted'){
        req.user.problemSolved.push(problemId);
        await req.result.save();
    }
    res.status(201).send(submittedResult);

    }
    catch (err) {
       res.status(500).send("internal Server Error "+ err); 
    }
}

async function run_the_problem(req, res) {
  try {
    const { code, language } = req.body;
    const problemId = req.params.id;

    if (!code || !language || !problemId) {
      return res.status(400).send("Some Field Missing");
    }

    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).send("Problem not found");
    }

    const language_id = getlanguageID(language);
    const submission_array_for_judge0 = problem.VisibleTestCases.map(tc => ({
      source_code: code,
      language_id,
      stdin: tc.input,
      expected_output: tc.output
    }));

    const submitBatchResult = await submitBatch(submission_array_for_judge0);
    const tokens = submitBatchResult.tokens;
    const testResult = await submitToken(tokens)

    let passed = 0;
    let runtime = 0;
    let memory = 0;
    let status = "accepted";
    let errorMessage = null;

    for (const test of testResult) {
      if (test.status_id === 3) {
        passed++;
        runtime += parseFloat(test.time || 0);
        memory = Math.max(memory, test.memory || 0);
      } else {
        status = test.status_id === 4 ? "error" : "wrong";
        errorMessage = test.stderr || test.compile_output;
        break;
      }
    }

    return res.status(200).json({
      status,
      passed,
      total: problem.VisibleTestCases.length,
      runtime,
      memory,
      errorMessage
    });

  } catch (err) {
    return res.status(500).send("Internal Server Error " + err.message);
  }
}
async function problem_solved_by_user(req, res) {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).send("id is not present");
    }

    const person = await User.findById(userId)
      .populate("problemSolved", "title"); 

    if (!person) {
      return res.status(404).send("User not found");
    }

    if (!person.problemSolved || person.problemSolved.length === 0) {
      return res
        .status(200)
        .send("you solved zero Problem , Start Solving now");
    }

    return res.status(200).json(person.problemSolved);

  } catch (err) {
    return res.status(500).send("some error : " + err.message);
  }
}
async function fatch_submission_of_the_problem(req, res) {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = req.user._id;
    const { problemId } = req.params;

    const submissions = await Submission.find({
      userId,
      problemId
    }).sort({ createdAt: -1 });

    if (submissions.length === 0) {
      return res
        .status(200)
        .json({ message: "You haven't solved this problem yet." });
    }

    return res.status(200).json(submissions);

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: error.message });
  }
}  
async function hourlyLimiter(req, res, next) {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token missing",
      });
    }

    const key = `rate:${token}`;
    const now = Date.now();

    const exists = await client.exists(key);
    if (!exists) {
      await client.hSet(key, {
        count: 1,
        lastTime: now,
      });

      await client.expire(key, TTL_SECONDS);
      return next();
    }

    const data = await client.hGetAll(key);

    const count = Number(data.count);
    const lastTime = Number(data.lastTime);

    if (count >= MAX_REQUESTS) {
      return res.status(429).json({
        success: false,
        message: "60 requests per hour limit exceeded",
      });
    }

    if (now - lastTime < COOLDOWN_MS) {
      return res.status(429).json({
        success: false,
        message: "Please wait 15 seconds before next submission",
      });
    }

    await client.hSet(key, {
      count: count + 1,
      lastTime: now,
    });

    return next();
  } catch (err) {
    console.error("Rate limiter error:", err);
    return res.status(500).json({ message: "Rate limiter failed" });
  }
}
async function Ai_for_problems(req, res) {
  try {
    const problemId = req.params.id;
    const userId = req.user?._id?.toString() || "guest";

    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const redisKey = `ai:${userId}:${problemId}`;
    const cached = await client.get(redisKey);
    const history = cached ? JSON.parse(cached) : [];

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.0-pro"
    });

    const prompt = `
You are a DSA mentor.
Answer ONLY related to this problem.

Problem:
${problem.description}

Previous discussion:
${history.map(h => `Q: ${h.q}\nA: ${h.a}`).join("\n")}

User Question:
${req.body.question}
`;

    const result = await model.generateContent(prompt);
    const answer = result.response.text();

    history.push({
      q: req.body.question,
      a: answer
    });

    await client.set(redisKey, JSON.stringify(history), {
      EX: 1800
    });

    res.json({ answer });

  } catch (err) {
    console.error("Gemini Error:", err);
    res.status(500).json({ message: "Gemini AI failed" });
  }
}
export default {
  main,
  client,
  register,
  login,
  logout,
  Validator_function,
  TokenValidation,
  delete_the_profile,
  adminVerification,
  Admin_Registration,
  createtheproblem,
  getlanguageID,
  submitBatch,
  submitToken,
  Update_The_problem,
  Delete_The_Problem,
  Get_All_Problems,
  Get_Perticular_Problem,
  submit_the_problem,
  run_the_problem,
  problem_solved_by_user,
  fatch_submission_of_the_problem,
  hourlyLimiter,
  Ai_for_problems
};
