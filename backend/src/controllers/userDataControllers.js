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

module.exports = {
  getUserByEmail,
  getAllUsers,
};
