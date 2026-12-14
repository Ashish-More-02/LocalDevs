// ImageKit setup + small helpers for uploading / deleting user photos.
// Docs: backend/docs/Image-handling.md

const ImageKit = require("@imagekit/nodejs");
const { toFile } = require("@imagekit/nodejs");
const validator = require("validator");

const imagekit = new ImageKit({
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY, // backend only, never send to frontend
});

const USER_PHOTOS_FOLDER = "/localdevs/users";


const uploadToImageKit = async (file, fileName) => {
  const result = await imagekit.files.upload({
    file: file,
    fileName: fileName,
    folder: USER_PHOTOS_FOLDER,
    useUniqueFileName: true, // avoid overwriting another user's photo
  });

  return { url: result.url, fileId: result.fileId };
};

// Upload an image to ImageKit from a public URL.
// ImageKit's servers download the image themselves, so we don't handle any file bytes.
// Returns { url, fileId } -> store both in the DB (fileId is needed to delete later).
const uploadImageFromUrl = async (imageUrl, fileName) => {
  return uploadToImageKit(imageUrl, fileName);
};

// Upload an image file sent from the user's computer (multer's req.file, kept in memory).
const uploadImageFromFile = async (file, fileName) => {
  // toFile(value, name?, options?: { type?, lastModified? }): Promise<File>
  const fileData = await toFile(file.buffer, file.originalname, { type: file.mimetype });
  return uploadToImageKit(fileData, fileName);
};

// Pick the photo source from a request: a file from the computer wins over a photoUrl.
// Returns { url, fileId }, or null when no photo was sent.
// Throws { status: 400 } style errors for a bad url / failed upload.
const uploadUserPhoto = async (file, photoUrl) => {
  if (!file && !photoUrl) return null;

  if (!file && !validator.isURL(String(photoUrl))) {
    const err = new Error("please send a valid photoUrl");
    err.status = 400;
    throw err;
  }

  try {
    return file
      ? await uploadImageFromFile(file, "user-photo")
      : await uploadImageFromUrl(photoUrl, "user-photo");
    // generic name: the file name is public in the url, so no email / name here
  } catch (err) {
    const uploadErr = new Error("Unable to upload the photo: " + err.message);
    uploadErr.status = 400;
    throw uploadErr;
  }
};

// Delete an image from ImageKit. "Best effort": a failed delete only leaves
// an unused file in ImageKit, so we log it instead of failing the request.
const deleteImage = async (fileId) => {
  if (!fileId) return;

  try {
    await imagekit.files.delete(fileId);
  } catch (err) {
    console.error("ImageKit: failed to delete file " + fileId + " : " + err.message);
  }
};

module.exports = {
  imagekit,
  uploadImageFromUrl,
  uploadImageFromFile,
  uploadUserPhoto,
  deleteImage,
};
