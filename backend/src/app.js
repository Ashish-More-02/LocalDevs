const express = require("express");
const {CheckAdminAuth} = require("./middlewares/Auth_middleware");

const app = express();

const PORT = 8000;

// ------------------------ MIDDLEWARE ------------------------
app.use(express.json());

app.use("/test", (req, res) => {
  res.send("this is a testing endpoint");
});

// this middleware is only specifically for /admin route
app.use("/admin",CheckAdminAuth);

// ------------------------ MAIN ROUTES ------------------------
app.get("/user", (req, res) => {
  res.send("this is a user info : Ashish , more ! dummy data.");
});

app.post("/user", (req, res) => {
  const { name, age } = req.body;

  const userID = req.query.userID || 0;
  const password = req.query.password || "empty";

  console.log(
    `Name : ${name}, Age : ${age}, USERID : ${userID}, password : ${password}`
  );
  return res.status(200).json({ message: "Thanks , got the data! and your query params" });
});

app.put("/user", (req, res) => {
  const { name, age } = req.body;

  return res
    .status(200)
    .json({ message: "ok server will replace the info , got it !" });
});

app.patch("/user", (req, res) => {
  const { name, age } = req.body;

  return res.status(200).json({ message: "ok i will update the user info" });
});

app.delete("/user/:id", (req, res) => {
  const userID = req.params.id;

  return res
    .status(200)
    .json({
      message: `ok i will delete the user with the given ID : ${userID}`,
    });
});

app.get("/admin/getAllData",(req,res)=>{
  res.send("All data sent");
})

// ------------------------ ERROR HANDLING MIDDLEWARE ------------------------

app.use("/", (err, req, res, next) => {
  if(err){
    res.status(500).send("Something went wrong!");
  }
});

// ------------------------ END OF FILE ------------------------

app.listen(PORT, () => console.log("server running on port : " + PORT));
