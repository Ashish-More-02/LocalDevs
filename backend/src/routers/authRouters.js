const express = require("express");
const { signup } = require("../controllers/authControllers.js");
const { uploadPhoto } = require("../middlewares/upload_middleware.js");

const authRouter = express.Router();

// uploadPhoto: optional photo file from the computer (multipart/form-data, field "photo")
authRouter.post("/signup", uploadPhoto, signup);

module.exports = {
  authRouter,
};
