const { User } = require("../models/users");

// get one user by email
const getUserByEmail = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      message: "Email not received by the server, please send valid emailID",
    });
  }

  try {
    let userData = await User.findOne({ email: email });
    if (!userData) {
      return res.status(404).json({ message: "user not found in DB" });
    }
    return res
      .status(201)
      .json({ message: "user found successfully ", userData: userData });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "server Error , unable to user email" });
  }
};

// get all users , also check jwt
const getAllUsers = async (req, res) => {
  // if this controller is called it means , the checkJWT found a valid token, and the user is a logged in user
  // now we can give data to the user

  try {
    let allUsersData = await User.find({}).exec();

    if (!allUsersData) {
      return res.status(500).json({ message: "All Users Data not found!" });
    }

    return res
      .status(200)
      .json({ message: "Found all users Data!", data: allUsersData });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "something went wrong , not sure ." });
  }
};

// Delete a user
const deleteUser = async (req, res) => {
  const userID = req.user.userID; // getting it cause the middleware have saved the userID into this from the token

  if (!userID) {
    return res
      .status(400)
      .json({ message: "user ID not found, got some error" });
  }

  try {
    const userDeleted = await User.findByIdAndDelete(userID);

    if(!userDeleted){
        return res.status(404).json({message:"user not found"});
    }

    return res.status(200).json({ message: "user delete successfully" });
  } catch (err) {
    return res.status(500).json({
      message:
        "something went wrong while deleting a user , please try again! : " +
        err.message,
    });
  }
};

// update a user
const updateUser = async (req, res) => {
  const userID = req.user.userID; // getting it cause the middleware have saved the userID into this from the token
  const allowed_updates = [
    "photoUrl",
    "about",
    "gender",
    "skills"
  ]
  const data = req.body.data;

  // empty object {} is truthy, so also check it has at least one key
  if (!data || Object.keys(data).length === 0) {
    return res
      .status(400)
      .json({
        message: "no data found to update , please send some data to update",
      });
  }

  if (!userID) {
    return res
      .status(400)
      .json({ message: "user ID not found, got some error" });
  }

  const dataArr = Object.keys(data);

  const isUpdateAllowed = dataArr.every((k)=>{
    return allowed_updates.includes(k);
  });

  if(!isUpdateAllowed){
    return res
      .status(400)
      .json({ message: "Update is not allowed, for some of the fields sent" });
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(userID, data, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password");

    if(updatedUser == null){
        return res.status(404).json({message:"user no longer exists"})
    }

    return res
      .status(200)
      .json({ message: "user updates successfully ", data: updatedUser });
  } catch (err) {
    // schema validation failed (e.g. gender: "xyz") -> client sent bad data
    if (err.name === "ValidationError") {
      return res
        .status(400)
        .json({ message: "invalid data: " + err.message });
    }

    return res.status(500).json({
      message: "something went wrong while updating the user => " + err.message,
    });
  }
};

module.exports = {
  getUserByEmail,
  getAllUsers,
  deleteUser,
  updateUser,
};
