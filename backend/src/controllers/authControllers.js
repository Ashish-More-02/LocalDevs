const bcrypt = require("bcryptjs");
const { User } = require("../models/users.js");

async function signup(req, res) {
  try {
    const { firstName, lastName, email, password, age, gender } = req.body;

    // check that required fields are present
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        message:
          "firstName, lastName, email or password is missing, please send all data",
      });
    }

    const existingUser = await User.findOne({ email: email });

    // email already registered
    if (existingUser) {
      return res.status(409).json({
        message:
          "Email already present, use another email or sign in to continue!",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      firstName: firstName,
      lastName: lastName,
      email: email,
      password: hashedPassword,
      age: age ? age : -1,
      gender: gender,
    });

    return res.status(201).json({ message: "User data saved successfully!" });
  } catch (err) {
    return res
      .status(400)
      .json({ message: "Error saving the user data: " + err.message });
  }
}

// Note: older way of saving data (kept for learning reference, not used)
async function oldMethodToSaveData(userObj) {
  // create a new instance of the User model
  const user = new User(userObj);

  // call .save() on the instance (not on the model) to save it to the database
  await user.save();

  return "user saved successfully";
}

module.exports = {
  signup,
};
