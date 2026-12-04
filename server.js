
const express=require("express");
const http=require("http");
const {Server}=require("socket.io");
const crypto=require("crypto");
const app=express(), server=http.createServer(app), io=new Server(server);
app.use(express.static("public"));
app.get("/health",(req,res)=>res.json({ok:true}));
const rooms=new Map();
const code=()=>String(Math.floor(100000+Math.random()*900000));
function publicRoom(r){return {code:r.code,paper:r.paper,started:!!r.startedAt,deadline:r.deadline||null,students:[...r.students.values()].map(s=>({id:s.id,name:s.name,submitted:s.submitted,score:s.score}))};}
io.on("connection",socket=>{
  socket.on("host:create",({paper},cb)=>{
    if(!["A","B"].includes(paper))return cb({error:"Choose a valid paper."});
    let c=code();while(rooms.has(c))c=code();
    const hostToken=crypto.randomBytes(18).toString("hex");
    const room={code:c,paper,hostId:socket.id,hostToken,students:new Map(),startedAt:null,deadline:null};
    rooms.set(c,room);socket.join(c);
    cb({code:c,hostToken,room:publicRoom(room)});
  });
  socket.on("host:resume",({code:c,hostToken},cb)=>{
    const r=rooms.get(String(c||""));
    if(!r||r.hostToken!==hostToken)return cb({error:"Host session not found."});
    r.hostId=socket.id;socket.join(r.code);cb({room:publicRoom(r)});
    io.to(r.code).emit("room:update",publicRoom(r));
  });
  socket.on("student:join",({code:c,name},cb)=>{
    const r=rooms.get(String(c||"").trim());
    if(!r)return cb({error:"Room code not found. Check with your host."});
    if(r.startedAt)return cb({error:"This test has already started."});
    const clean=String(name||"").trim().slice(0,50);
    if(!clean)return cb({error:"Enter your name."});
    const id=crypto.randomBytes(8).toString("hex");
    r.students.set(id,{id,name:clean,socketId:socket.id,submitted:false,answers:[],score:null});
    socket.data.room=r.code;socket.data.studentId=id;socket.join(r.code);
    cb({ok:true,studentId:id,paper:r.paper});
    io.to(r.hostId).emit("room:update",publicRoom(r));
  });
  socket.on("host:start",({code:c,hostToken},cb)=>{
    const r=rooms.get(String(c||""));
    if(!r||r.hostToken!==hostToken)return cb({error:"Host session not found."});
    if(r.startedAt)return cb({error:"The test has already started."});
    r.startedAt=Date.now();r.deadline=r.startedAt+20*60*1000;
    io.to(r.code).emit("test:started",{deadline:r.deadline,paper:r.paper});
    io.to(r.hostId).emit("room:update",publicRoom(r));cb({ok:true,deadline:r.deadline});
  });
  socket.on("student:submit",({answers},cb)=>{
    const r=rooms.get(socket.data.room),id=socket.data.studentId;
    const s=r&&r.students.get(id);
    if(!r||!s||!r.startedAt||s.submitted)return cb&&cb({error:"Submission unavailable."});
    // Accept the client timer's automatic submission at expiry; late auto-submits must still be marked.
    const qs=require("./public/papers.json")[r.paper].questions;
    const safe=Array.isArray(answers)?answers.slice(0,qs.length):[];
    let score=0;qs.forEach((q,i)=>{if(safe[i]===q.a)score++});
    s.answers=safe;s.score=score;s.submitted=true;
    io.to(r.hostId).emit("room:update",publicRoom(r));
    cb&&cb({ok:true,score,total:qs.length});
  });
  socket.on("disconnect",()=>{
    const r=rooms.get(socket.data.room),id=socket.data.studentId;
    if(r&&id){const s=r.students.get(id);if(s)s.connected=false;io.to(r.hostId).emit("room:update",publicRoom(r));}
  });
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log("Habs live exam server listening on "+PORT));
