// User schema in mongoose - all the validations in this schema is set by mongoose
// so mongoose dosen't allow us to store anything which dosen't pass the schema checks
// as mongodb can allow us to store anything if these validations are not there,
// as mongodb is schema less by default.

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const validator = require("validator");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      minlength: 2,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      validate: function (email) {
        const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
        // using ^ and $ , ensure that in the entire string only a single email address is present , and not a sentence burried with email in it.
        return emailRegex.test(email.trim());
      },
    },
    password: {
      type: String,
      required: true,
      validate: {
        validator : (value)=> validator.isStrongPassword(value),
        message: "Please enter a strong and correct password",
      }
    },
    age: {
      type: Number,
      min: 18,
      required: true
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: true,
      validate: function (value) {
        if (!["male", "female", "other"].includes(value)) {
          throw new Error("Gender data is not valid a message from user model");
        }
      },
    },
    photoUrl: {
      type: String,
      default: function () {
        if (this.gender == "male") {
          return "https://hostalitecloud.com/crb/wp-content/uploads/2025/10/dummy-user-male.jpg";
        } else {
          return "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_mwJNPQwLs_5JmmjeZXh6GAuU0L_SuMkj5rrrPQ8B936jrwDoCF5uXG1G&s=10";
        }
      },
      validate : {
        validator : (value)=> validator.isURL(value),
        message: "please enter a valid photoURL only",
      }
    },
    // ImageKit file id of the uploaded photo (empty while using the default photo).
    // Needed to delete the old photo from ImageKit when the user changes it.
    photoFileId: {
      type: String,
    },
    about: {
      type: String,
      default: "This is a default value of the user",
    },
    skills: {
      type: [{ type: String, maxlength: 30 }],
      validate: {
        validator: (arr) => arr.length <= 20,
        message: "You can add at most 20 skills",
      },
    },
  },
  // timestamps: true automatically adds createdAt and updatedAt fields
  { timestamps: true },
);

// helper method that we can call on instance of User model 
// do not use arrow function here cause they don't have their own 'this' binding
userSchema.methods.getJWT = async function(){
  const user = this;

  const token = await jwt.sign({userID: user._id}, process.env.JWT_SECRET, {
    expiresIn: "72h"
  });

  return token;
}

const User = mongoose.model("User", userSchema);

module.exports = {
  User,
};
