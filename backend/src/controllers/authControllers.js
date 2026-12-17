const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User } = require("../models/users.js");
const { uploadUserPhoto, deleteImage } = require("../config/imagekit.js");
const { validateSignupData } = require("../utils/validation.js");

async function signup(req, res) {
  try {
    const { firstName, lastName, email, password, age, gender, photoUrl } =
      req.body;

    // validate signup data
    validateSignupData(req);

    const existingUser = await User.findOne({ email: email });

    // email already registered
    if (existingUser) {
      return res.status(409).json({
        message:
          "Email already present, use another email or sign in to continue!",
      });
    }

    // photo is optional: a file from the computer (req.file, via multer) or a photoUrl.
    // If sent, upload it to ImageKit and store the ImageKit url,
    // otherwise the schema's default photo is used
    let photo = null;
    try {
      photo = await uploadUserPhoto(req.file, photoUrl);
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
      await User.create({
        firstName: firstName,
        lastName: lastName,
        email: email,
        password: hashedPassword,
        age: age ? age : -1,
        gender: gender,
        // only set when a photo was uploaded, so the schema default still works
        ...(photo && { photoUrl: photo.url, photoFileId: photo.fileId }),
      });
    } catch (err) {
      // user was not saved -> remove the photo we just uploaded
      await deleteImage(photo?.fileId);
      throw err;
    }

    return res.status(201).json({ message: "User data saved successfully!" });
  } catch (err) {
    return res
      .status(400)
      .json({ message: "Error saving the user data: " + err.message });
  }
}

async function signin(req, res) {
  try {
    const { email, password } = req.body;

    // empty check
    if (!email || !password) {
      throw new Error("Email or Password missing, please send both data");
    }

    // find the user email
    const userData = await User.findOne({ email: email });

    // user email not present
    if (!userData) {
      throw new Error("Email is not present , please try signup first");
    }

    // check password
    const pass = await bcrypt.compare(password, userData.password);

    if (!pass) {
      throw new Error("Incorrect password , please try again.");
    }

    // create JWT token for user - a ticket to access all our protected APIs for 3 days.
    const token = jwt.sign(
      {
        userID: userData._id,
      },
      process.env.JWT_SECRET,
      { expiresIn: "72h" },
    );

    if (!token) {
      throw new Error("Error generating a JWT token!");
    }

    // finally send the values to frontend now
    return res
      .status(200)
      .cookie("token", token, {
        httpOnly: true, // JS on the page can't read it (blocks XSS token theft)
        secure: process.env.NODE_ENV === "production", // HTTPS only in prod
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        maxAge: 72 * 60 * 60 * 1000, // 72h, same as the JWT expiry (in ms)
      })
      .json({ message: "SignIn successful!"});
  
  } catch (err) {
    return res.json(400).json({ message: `Error logging in : ${err.message}` });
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
  signin
};
