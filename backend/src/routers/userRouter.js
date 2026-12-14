const express = require("express");
const {
  getUserByEmail,
  getAllUsers,
  deleteUser,
  updateUser,
} = require("../controllers/userDataControllers");
const { checkJWTToken } = require("../middlewares/Auth_middleware");
const { uploadPhoto } = require("../middlewares/upload_middleware");

const userRouter = express.Router();

// get one user
userRouter.post("/getoneuser", getUserByEmail);
// get all users + checkJWT middleware
userRouter.post("/getallusers", checkJWTToken, getAllUsers);
// delete a user
userRouter.delete("/deleteuser", checkJWTToken, deleteUser);
// update a user with patch request
// uploadPhoto: optional new photo file from the computer (multipart/form-data, field "photo")
userRouter.patch("/updateuser", checkJWTToken, uploadPhoto, updateUser);

module.exports = {
  userRouter,
};
