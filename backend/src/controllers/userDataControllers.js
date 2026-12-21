const { User } = require("../models/users");
const { uploadUserPhoto, deleteImage } = require("../config/imagekit");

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
    let allUsersData = await User.find({}).select("-password").exec();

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
    // check user
    const userDeleted = await User.findByIdAndDelete(userID);

    if (!userDeleted) {
      return res.status(404).json({ message: "user not found" });
    }

    // delete image from imageKit (after the user is deleted)
    await deleteImage(userDeleted.photoFileId);

    // clear cookie and send response to user
    return res
      .status(200)
      .clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // returns true or false
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      })
      .json({ message: "user delete successfully" });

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
  let data = req.body.data || {};

  // multipart/form-data (photo file from the computer) sends "data" as a JSON string
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch (err) {
      return res
        .status(400)
        .json({ message: "data must be valid JSON, e.g. {\"about\":\"hi\"}" });
    }
  }

  // nothing to update: no fields (empty object {} is truthy, so check keys) and no photo file
  if (Object.keys(data).length === 0 && !req.file) {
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

  // new photo (file from the computer or data.photoUrl) -> upload it to ImageKit first,
  // then save the ImageKit url + fileId
  let newPhoto = null;
  let oldPhotoFileId = null;

  try {
    newPhoto = await uploadUserPhoto(req.file, data.photoUrl);
  } catch (err) {
    return res.status(err.status || 500).json({ message: err.message });
  }

  if (newPhoto) {
    data.photoUrl = newPhoto.url;
    data.photoFileId = newPhoto.fileId;
  }

  try {
    if (newPhoto) {
      // remember the old photo, so we can delete it from ImageKit after the update
      const oldUser = await User.findById(userID).select("photoFileId");
      oldPhotoFileId = oldUser?.photoFileId;
    }

    const updatedUser = await User.findByIdAndUpdate(userID, data, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password");

    if(updatedUser == null){
        await deleteImage(newPhoto?.fileId); // nobody to attach the photo to
        return res.status(404).json({message:"user no longer exists"})
    }

    // new photo saved -> the old one is not used anymore
    if (newPhoto) {
      await deleteImage(oldPhotoFileId);
    }

    return res
      .status(200)
      .json({ message: "user updates successfully ", data: updatedUser });
  } catch (err) {
    // update failed -> remove the photo we just uploaded
    await deleteImage(newPhoto?.fileId);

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

// get user profil info 
const getProfileData = async(req,res)=>{
  const {userID} = req.user;

  if (!userID) {
    return res
      .status(400)
      .json({ message: "user ID not found, got some error" });
  }

  const userData = await User.findOne({_id:userID});

  if(!userData){
    return res.status(404).json({message:"user data not found"});
  }

  return res.status(200).json({message:"user profile data found", data:{
    firstName: userData.firstName,
    lastName: userData.lastName,
    email: userData.email,
    age: userData.age? userData.age : null,
    gender: userData.gender,
    photoUrl: userData.photoUrl ?? null,
    about : userData.about ?? null,
    skills : userData.skills ?? null,
  }})

}

module.exports = {
  getUserByEmail,
  getAllUsers,
  deleteUser,
  updateUser,
  getProfileData
};
