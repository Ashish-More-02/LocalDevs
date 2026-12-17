const jwt = require("jsonwebtoken");

const CheckAdminAuth = (req, res, next) => {
  console.log("Admin auth is getting checked!");
  const token = "xyz";
  const isAdminAuthorized = token === "xyz";

  if (!isAdminAuthorized) {
    res.status(401).send("Unauthorised request to admin endpont");
  } else {
    next();
  }
};

const checkJWTToken = (req, res, next) => {
  // const header = req.headers.authorization;
  const {token} = req.cookies;

  // if (!header) {
  //   return res
  //     .status(401)
  //     .json({
  //       message:
  //         "Authorization headers not found , please send valid jwt token !",
  //     });
  // }

  // "Bearer token"
  // const token = header.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "jwt token not found" });
  }

  try {
    const userPayload = jwt.verify(token, process.env.JWT_SECRET);

    req.user = userPayload;

    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Invalid or expired token, please login again!" });
    }
};

module.exports = {
  CheckAdminAuth,
  checkJWTToken
};
