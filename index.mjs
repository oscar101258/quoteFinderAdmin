import express from "express";
import mysql from "mysql2/promise";

const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool
const pool = mysql.createPool({
  host: "wiad5ra41q8129zn.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
  user: "ev8j2j9kchianjy4",
  password: "dkwlhr2pbe0cs205",
  database: "x98xqf0tvk5qvqce",
  connectionLimit: 10,
  waitForConnections: true,
});
//Problem i was running into was that I was crating two different routes to route the same thing ('/'), This was an issue because one of the was taking priority over the other and was not running at all
//To fix this I creating two variables sqlAuthors and sqlCategory and I proceded to do the rest as shown in previous labs and hws
//routes
app.get("/", async (req, res) => {
  //routing for authors
  let sqlAuthors = `SELECT authorId, firstName, lastName 
            FROM q_authors 
            ORDER BY lastName`;
  const [authors] = await pool.query(sqlAuthors);
  // Category
  let sqlCategory = `SELECT DISTINCT category 
                       FROM quotes 
                       ORDER BY category ASC`;
  const [category] = await pool.query(sqlCategory);
  //Likes
  let sqlLikes = `SELECT MIN(likes) AS minLikes, MAX(likes) AS maxLikes FROM quotes`;
  const [likes] = await pool.query(sqlLikes);
  res.render("index.ejs", { authors, category, likes: likes[0] });
});

// //routes to main page sarch by category options
// app.get("/", async (req, res) => {
//   let sql = `SELECT DISTINCT category FROM quotes ORDER BY category ASC`;
//   const [category] = await pool.query(sql);
//   res.render("index.ejs", { category });
// });
// //Display form to add new author
// app.get("/addAuthor", (req, res) => {
//   res.render("addAuthor.ejs");
// });
//Search By Keyword
app.get("/searchByKeyword", async (req, res) => {
  let keyword = req.query.keyword;
  if (keyword.length < 3) {
    return res.send(
      '<p style="color:red;">Please enter a word with more than 3 characters</p>'
    );
  }
  let sql = `SELECT  authorId, firstName, lastName, quote
                FROM q_quotes
                NATURAL JOIN q_authors
                WHERE quote LIKE ?`;
  let sqlParams = [`%${keyword}%`];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results.ejs", { rows });
});

//Search By Author
app.get("/searchByAuthor", async (req, res) => {
  let userAuthorId = req.query.authorId;
  let sql = `SELECT authorId, firstName, lastName, quote FROM q_quotes NATURAL JOIN q_authors WHERE authorId = ?`;
  let sqlParams = [userAuthorId];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results.ejs", { rows });
});
//Search By Category
app.get("/searchByCategory", async (req, res) => {
  let userCategory = req.query.categoryId;
  let sql = `
    SELECT q.quote, a.firstName, a.lastName, q.category
    FROM quotes AS q
    JOIN q_authors AS a ON q.authorId = a.authorId
    WHERE q.category = ?
    ORDER BY q.category ASC
  `;
  let sqlParams = [userCategory];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results.ejs", { rows, sqlParams });
});

//implementing API
app.get("/api/author/:id", async (req, res) => {
  let authorId = req.params.id;
  let sql = `SELECT *   
              FROM q_authors 
              WHERE authorId = ?`;
  const [rows] = await pool.query(sql, [authorId]);
  res.send(rows);
});

//Stores author data into data arrays
// app.post("/addAuthor", async (req, res) => {
//   let firstName = req.body.fn;
//   let lastName = req.body.ln;
//   let sql = `INSERT INTO authors
//             (firstName, lastName)
//             VALUES (?, ?)`;
//   let sqlParams = [firstName, lastName];
//   const [rows] = await pool.query(sql, sqlParams);
//   res.render("addAuthor.ejs");
// });

//Search By Likes
app.get("/searchBylikes", async (req, res) => {
  let minLikes = parseInt(req.query.minLikes);
  let maxLikes = parseInt(req.query.maxLikes);
  let sql = `SELECT q.quote, a.firstName, a.lastName, q.likes
    FROM quotes AS q
    JOIN q_authors AS a ON q.authorId = a.authorId
    WHERE q.likes BETWEEN ? AND ?
    ORDER BY q.likes DESC`;
  let sqlParams = [minLikes, maxLikes];
  const [rows] = await pool.query(sql, sqlParams);
  res.render("results.ejs", { rows });
});

app.get("/dbTest", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT CURDATE()");
    res.send(rows);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).send("Database error!");
  }
}); //dbTest

app.listen(3000, () => {
  console.log("Express server running");
});
