const express = require("express");

const app = express();

const PORT = 8000;

app.use((req,res)=>{
    res.send("hello from server!");
    next();
})

app.use("/hello", (req,res)=>{
    res.send("hello , hello , hello");
    next();
})

app.use("/test", (req,res)=>{
    res.send("this is a testing endpoint");
    next();
})

app.listen(PORT, () => console.log("server running on port : " + PORT));