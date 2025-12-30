import express from "express";
import function1 from "../importantfunction/onepagefuction.js";

const authRouter = express.Router();

authRouter.post("/register", function1.register);
authRouter.post("/login", function1.login);
authRouter.delete(
  "/deleteprofile",
  function1.TokenValidation,
  function1.delete_the_profile
);

authRouter.post(
  "/logout",
  function1.TokenValidation,
  function1.logout
);

authRouter.post(
  "/admin/register",
  function1.TokenValidation,
  function1.adminVerification,
  function1.Admin_Registration
);
// this api for when token is store is browser and validation user , instant of lagin again and again
authRouter.get('/check', function1.TokenValidation,(req,res)=>{
  const reply={
    firstName:req.user.firstName,
    emailId:req.user.emailId,
    _id:req.user._id
  }
  res.status(200).json({
    user:reply,
    message:"Valid User"
  });
})

export default authRouter;
