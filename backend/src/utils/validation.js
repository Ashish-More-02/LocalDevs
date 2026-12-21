const validator = require("validator");

function validateSignupData(req) {
  const { firstName, lastName, email, password ,age} = req.body;

  try {
    // check that required fields are present
    if (!firstName || !lastName || !email || !password || !age) {
      throw new Error(
        "firstName, lastName, email, password or age is missing, please send all required data",
      );
    }
    // check email
    if (!validator.isEmail(email)) {
      throw new Error("Email is not Valid");
    }
    // check password
    else if (!validator.isStrongPassword(password)) {
      throw new Error(
        "Password is not strong enough, create a strong password with at least 1 uppercase , 1 lowercase ,symbol, numbers and at least 8 characters long. ",
      );
    }
  } catch (err) {
    throw new Error(`Error from validator function : ${err.message}`);
  }
}

module.exports = {
  validateSignupData,
};
