import express from "express";
const problemRouter = express.Router();
import fun from "../importantfunction/onepagefuction.js"

problemRouter.post(
  "/create",
   fun.TokenValidation,
   fun.adminVerification,
   fun.createtheproblem
);

problemRouter.put(
  "/update/:id",
   fun.TokenValidation,
   fun.adminVerification,
   fun.Update_The_problem
);

problemRouter.delete(
  "/:id",
   fun.TokenValidation,
   fun.adminVerification,
   fun.Delete_The_Problem
);

problemRouter.get("/solvedproblem",fun.TokenValidation,fun.problem_solved_by_user ); 
problemRouter.get("/:id",fun.TokenValidation , fun.Get_Perticular_Problem );
problemRouter.get("/", fun.TokenValidation , fun.Get_All_Problems);
problemRouter.get('/fatchsubmissionoftheproblem/:id',fun.TokenValidation,fun.fatch_submission_of_the_problem);
problemRouter.post("/submission/:id",fun.TokenValidation , fun.hourlyLimiter , fun.submit_the_problem);
problemRouter.post("/run/:id",fun.TokenValidation , fun.hourlyLimiter , fun.run_the_problem);
problemRouter.post("/ai/:id",fun.TokenValidation , fun.Ai_for_problems);

export default problemRouter;