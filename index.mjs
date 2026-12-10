import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

//setting up database connection pool
const pool = mysql.createPool({
    host: "ctgplw90pifdso61.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "epj1ojtnngafaa57",
    password: "q24jogfvst6c9asq",
    database: "kwc9vdb5u4jmiub1",
    connectionLimit: 10,
    waitForConnections: true,

    ssl: {
        rejectUnauthorized: false
    }
});

const conn = await pool.getConnection();

//routes
app.get('/', (req, res) => {
   res.render('index')
});

app.get("/dbTest", async(req, res) => {
   try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

app.get("/author/new", (req, res) => {
    res.render("newAuthor");
});

app.post("/author/new", async function(req, res) {
    let fName = req.body.fName;
    let lName = req.body.lName;
    let birthDate = req.body.birthDate;
    let deathDate = req.body.deathDate;
    let sex = req.body.sex;
    let profession = req.body.profession;
    let country = req.body.country;
    let portrait = req.body.portrait;
    let biography = req.body.biography;

    let sql = `INSERT INTO q_authors
        (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    let params = [
        fName,
        lName,
        birthDate || null,
        deathDate || null,
        sex,
        profession,
        country,
        portrait,
        biography
    ];

    const [rows] = await conn.query(sql, params);

    res.render("newAuthor", {
        "message": "Author added!"
    });
});

app.get("/authors", async function(req, res){
 let sql = `SELECT *
            FROM q_authors
            ORDER BY lastName`;
 const [rows] = await conn.query(sql);
 res.render("authorList", {"authors":rows});
});

app.get("/author/edit", async function(req, res){

    let authorId = req.query.authorId;

    let sql = `SELECT *,
               DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
               DATE_FORMAT(dod, '%Y-%m-%d') dodISO
               FROM q_authors
               WHERE authorId = ?`;

    const [rows] = await conn.query(sql, [authorId]);

    res.render("editAuthor", {"authorInfo": rows});
});


app.post("/author/edit", async function(req, res){

    let sql = `UPDATE q_authors
               SET firstName = ?,
                   lastName = ?,
                   dob = ?,
                   dod = ?,
                   sex = ?,
                   profession = ?,
                   country = ?,
                   portrait = ?,
                   biography = ?
               WHERE authorId = ?`;

    let params = [
        req.body.fName,
        req.body.lName,
        req.body.dob || null,
        req.body.dod || null,
        req.body.sex,
        req.body.profession,
        req.body.country,
        req.body.portrait,
        req.body.biography,
        req.body.authorId
    ];

    const [rows] = await conn.query(sql, params);

    res.redirect("/authors");

});

app.get("/author/delete", async function(req, res){

    let authorId = req.query.authorId;

    let sql = `DELETE
    FROM q_authors
    WHERE authorId = ?`

    const [rows] = await conn.query(sql, [authorId]);

    res.redirect("/authors");
});

app.get("/quotes", async function(req, res) {
    let sql = `SELECT q.*, a.firstName, a.lastName
               FROM q_quotes q
               JOIN q_authors a ON q.authorId = a.authorId`;

    const [rows] = await conn.query(sql);

    res.render("quotes", {"quotes": rows});
});

app.get("/quote/edit", async function(req, res){

    let quoteId = req.query.quoteId;

    let sql = `SELECT *
               FROM q_quotes
               WHERE quoteId = ?`;

    const [rows] = await conn.query(sql, [quoteId]);

    let authorSQL = `SELECT * FROM q_authors ORDER BY lastName`;
    const [authors] = await conn.query(authorSQL);

    res.render("editQuote", {
        "quoteInfo": rows,
        "authors": authors
    });

});

app.post("/quote/edit", async function(req, res){

    let sql = `UPDATE q_quotes
               SET quote = ?,
                   authorId = ?,
                   category = ?,
                   likes = ?
               WHERE quoteId = ?`;

    let params = [
        req.body.quote,
        req.body.authorId,
        req.body.category,
        req.body.likes || 0,
        req.body.quoteId
    ];

    const [rows] = await conn.query(sql, params);

    res.redirect("/quotes");

});

app.get("/quote/delete", async function(req, res){

    let quoteId = req.query.quoteId;

    let sql = `DELETE
               FROM q_quotes
               WHERE quoteId = ?`;

    const [rows] = await conn.query(sql, [quoteId]);

    res.redirect("/quotes");

});

app.get("/quote/new", async function(req, res) {

    let sql = `SELECT * FROM q_authors ORDER BY lastName`;
    const [rows] = await conn.query(sql);

    res.render("newQuote", {"authors": rows});

});

app.post("/quote/new", async function(req, res) {

    let sql = `INSERT INTO q_quotes
               (quote, authorId, category, likes)
               VALUES (?, ?, ?, ?)`;

    let params = [
        req.body.quote,
        req.body.authorId,
        req.body.category,
        req.body.likes || 0
    ];

    const [rows] = await conn.query(sql, params);

    res.redirect("/quotes");

});

app.listen(3000, ()=>{
    console.log("Express server running")
})