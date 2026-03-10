import express from "express";
import bodyParser from "body-parser";
import pg from "pg";

const app = express();
const port = 3000;

const db = new pg.Client({
    user: "postgres",
    host: "localhost",
    database: "world",
    password: "H3ll0W0rld",
    port: 5433,
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let currentUserId = 1

async function checkVisisted() {
    const result = await db.query("SELECT country_code FROM visited_countries where user_id = ($1)", [currentUserId]);
    let countries = [];
    result.rows.forEach((country) => {
        countries.push(country.country_code);
    });
    return countries;
}

async function getUsers() {
    const results = await db.query("Select * from app_user");
    return results.rows;
}

app.get("/", async(req, res) => {
    const countries = await checkVisisted();
    const users = await getUsers();
    const user = users.find(user => { return user.id === currentUserId });
    res.render("index.ejs", {
        countries: countries,
        total: countries.length,
        users: users,
        color: user.color,
    });
});
app.post("/add", async(req, res) => {
    const input = req.body["country"];
    try {
        const result = await db.query(
            "SELECT country_code FROM countries WHERE LOWER(country_name) LIKE '%' || $1 || '%';", [input.toLowerCase()]
        );

        const data = result.rows[0];
        const countryCode = data.country_code;
        try {
            await db.query(
                "INSERT INTO visited_countries (country_code, user_id) VALUES ($1, $2)", [countryCode, currentUserId]
            );
        } catch (err) {
            console.log(err);
        }
    } catch (err) {
        console.log(err);
    }
    res.redirect("/");
});
app.post("/user", async(req, res) => {
    if (req.body.add === "new") {
        return res.render("new.ejs");
    } else if (!req.body.user) {
        return res.redirect("/")
    }
    try {
        const user_id = parseInt(req.body.user);
        const response = await db.query("Select * from app_user where id = ($1)", [user_id]);
        const user = response.rows[0];
        if (user) {
            currentUserId = user.id;
        }
    } catch (err) {
        console.log(err);
    }
    return res.redirect("/")
});

app.post("/new", async(req, res) => {
    //Hint: The RETURNING keyword can return the data that was inserted.
    //https://www.postgresql.org/docs/current/dml-returning.html
    if (req.body.name && req.body.color) {
        try {
            const response = await db.query("INSERT into app_user (name, color) values ($1, $2) returning id", [req.body.name, req.body.color]);
            const user_id = response.rows[0].id;
            currentUserId = user_id || currentUserId;
        } catch (err) {
            console.log(err);
        }
    }
    res.redirect("/")
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});