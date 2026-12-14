// Accepts an optional photo file from the user's computer (multipart/form-data, field name "photo").
// The file is kept in memory (req.file.buffer) and then sent to ImageKit by the controller.
// JSON requests are skipped by multer, so sending a photoUrl in JSON still works.

// the multer.memoryStorage puts it on req.file
/* 
req.file = {
  fieldname: "photo",
  originalname: "me.png",
  mimetype: "image/png",
  size: 48213,
  buffer: <Buffer 89 50 4e 47 ...>, // the actual bytes of the image
} 
*/
const multer = require("multer");

const MAX_PHOTO_SIZE_MB = 5;

const myUpload = multer({
  storage: multer.memoryStorage(), // no temp files on disk
  limits: { fileSize: MAX_PHOTO_SIZE_MB * 1024 * 1024, files: 1 },
  // the below function checks which file to upload or which file to skip
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

// wrap multer so its errors (too big, not an image, wrong field) return 400 instead of 500
const uploadPhoto = (req, res, next) => {
  // build multers middleware , returns a function
  const multerMiddleware = myUpload.single("photo");
  // call the function right here
  multerMiddleware(req, res, (err) => {
    if (!err) return next();

    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({
          message: `Photo is too large, max size is ${MAX_PHOTO_SIZE_MB} MB`,
        });
    }

    return res
      .status(400)
      .json({ message: "Photo upload error: " + err.message });
  });
};

module.exports = {
  uploadPhoto,
};

/*
const multerMiddleware = myUpload.single("photo");  // returns a function 
multerMiddleware(req, res, ourCallback);
*/
