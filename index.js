const express= require('express');
const app=express();
const port=4010;

app.use(express.static(__dirname + '/public/'));

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    next();
  });

app.get('/',(req,res)=>{
    res.sendFile('index.html');
})

app.get('/snake',(req,res)=>{
    res.sendFile('index.html');
})

app.listen(port,()=>{
    console.log("server started on port: ",port)
})