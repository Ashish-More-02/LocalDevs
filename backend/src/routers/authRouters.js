const express = require("express");
const { signup ,signin,logout,updatePassword} = require("../controllers/authControllers.js");
const { uploadPhoto } = require("../middlewares/upload_middleware.js");
const {checkJWTToken} = require("../middlewares/Auth_middleware.js");

const authRouter = express.Router();

// uploadPhoto: optional photo file from the computer (multipart/form-data, field "photo")
authRouter.post("/signup", uploadPhoto, signup);
authRouter.post("/signin",signin)
authRouter.post("/logout",logout);
authRouter.patch("/updatepassword",checkJWTToken, updatePassword);

module.exports = {
  authRouter,
};
