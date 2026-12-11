const express = require("express");
const {
  getUserByEmail,
  getAllUsers,
} = require("../controllers/userDataControllers");
const { checkJWTToken } = require("../middlewares/Auth_middleware");

const userRouter = express.Router();

// get one user
userRouter.post("/getoneuser", getUserByEmail);
// get all users + checkJWT middleware
userRouter.post("/getallusers", checkJWTToken, getAllUsers);

module.exports = {
  userRouter,
};
