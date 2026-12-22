const express= require('express');
const app=express();
const port=4010;

app.use(express.static(__dirname + '/public/'));

app.get('/',(req,res)=>{
    res.sendFile('index.html');
})

app.get('/snake',(req,res)=>{
    res.sendFile('index.html');
})

app.listen(port,()=>{
    console.log("server started on port: ",port)
})