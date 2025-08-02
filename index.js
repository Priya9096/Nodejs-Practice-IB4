//Creation of Server:
const cors = require('cors');
const express = require('express')
const app = express()
app.use(cors());
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const jwt = require('jsonwebtoken')

const mydbPath = path.join(__dirname,'goodreads.db')
let db = null;

//Connection with sqlite DB:
const initializeDB = async ()=>{
    try{
        db = await open({
        filename: mydbPath,
        driver: sqlite3.Database
    })
    console.log("Database Connection success")
    }
    catch(err){
        console.log("Database Connection Failed")
    }
}
initializeDB()

//Verify Login:
const verifyLogin = (req,res,next)=>{
    const authHeader = req.headers['authorization'];
    if(authHeader == undefined){
        res.send("Login failed!...Missing Token in Headers")
    }
    else {
        const jwtToken = authHeader.split(" ")[1];
        jwt.verify(jwtToken,"ABC",(err,payload)=>{
            if(err){
                res.send('Invalid JWT Token')
            }
            else {
                next()
            }
        })
    }
}

//API :
app.get('/hello/',(req,res)=>{
    res.send("Hello from express")
})

//API:To Create Project Table:
app.get('/create/',(req,res)=>{
    const query = `CREATE TABLE PROJECT(PROJECT_ID INT, PROJECT_NAME TEXT)`;
    db.run(query);
    res.send("Table Created Successfully")
})

app.use(express.json())
//API: To insert Data into Project Table:
app.post('/addProject/',(req,res)=>{
    const projectDetails = req.body;
    const {id,name} = projectDetails;
    const query = `INSERT INTO PROJECT(PROJECT_ID,PROJECT_NAME) VALUES(${id},'${name}')`;
    db.run(query);
    res.send('Row Inserted Successfully...!!')
})

//API to get all Data from Project table:
app.get('/projects/',verifyLogin,async (req,res)=>{
    const data = await db.all(`SELECT * FROM PROJECT`);
    res.send(data);h
})


//Delete Project API using Project ID:
app.delete('/remove/:id',async (req,res)=>{
    const {id} = req.params;
    const query = `DELETE FROM PROJECT WHERE PROJECT_ID = ${id}`;
    await db.run(query);
    res.send("Project Deleted...!!")
})


//Get Specific Project API:
app.get('/projects/:id',async (req,res)=>{
    const {id} = req.params;
    const query = `select * from project where project_id = ${id}`
    const data = await db.get(query);
    res.send(data);
})


//Filter project by project names.
app.get('/searchproject/',async (req,res)=>{
    const {search_q} = req.query;
    const data = await db.all(`SELECT * FROM PROJECT WHERE PROJECT_NAME LIKE '%${search_q}%'`);
    res.send(data);
})

//Creating User Table to store Registered User Data:
app.get('/createUser/',async (req,res)=>{
    await db.run(`CREATE TABLE USER(USERNAME TEXT, PASSWORD TEXT, CITY TEXT)`);
    res.send("User Table Created Successfully...Do Not request for this Path Again..!")
});

//Register API:
app.post('/register/',async(req,res)=>{
    const {username,password,city} = req.body;
    const data = await db.get(`select * from user where username = '${username}'`);
    if(data == undefined){
        const query = `INSERT INTO USER(USERNAME,PASSWORD,CITY) 
        VALUES('${username}','${password}','${city}')`;
        await db.run(query);
        res.send('User Registered Successfully...! ')
    }
    else {
        res.send("User with this username Already present..! ")
    }
});

//Login API:
app.post('/login/',async (req,res)=>{
    const {username,password} = req.body;
    const checkRegister = await db.get(`select * from user where username = '${username}'`);
    if(checkRegister !=undefined){
        if(password == checkRegister.PASSWORD){
            const payload = {username:username}
            const jwtToken = jwt.sign(payload,"ABC");
            res.send(jwtToken);
        }
        else {
            res.send('Password is Incorrect...!')
        }
    }
    else {
        res.send('Login Failed..! User is Not Registered..!')
    }
})

//API to get all Registered user Data without Login: /usersData/
app.get('/userData/',async (req,res)=>{
    const data = await db.all(`select * from user`);
    res.send(data);
})


app.listen(3000,()=>{
    console.log("Server Started")
})
