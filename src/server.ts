import express, { Request, Response } from "express";
import { Pool } from "pg";
import dotenv from "dotenv"
import path from "path"
const app = express();
const port = 5001;
dotenv.config({path:path.join(process.cwd(),".env")})
// PostgreSQL pool
const pool = new Pool({
  connectionString: `${process.env.CONNECTION_STR}`,
});

// Middleware
app.use(express.json());

// Initialize DB
const initDB = async () => {
  try {
    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.users(
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        age INT,
        phone VARCHAR(15),
        address TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Todos table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.todos(
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES public.users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        completed BOOLEAN DEFAULT false,
        due_date DATE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("✅ Tables created successfully in public schema!");
  } catch (error) {
    console.error("❌ Error creating tables:", error);
  }
};

initDB();


// ==================== USERS API ==================== //

// Get all users
app.get("/users", async (req: Request, res: Response) => {
  try {
    const { rows } = await pool.query("SELECT * FROM public.users ORDER BY id");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error });
  }
});

// Create user
app.post("/users", async (req: Request, res: Response) => {
  const { name, email, age, phone, address } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO public.users(name, email, age, phone, address)
       VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [name, email, age, phone, address]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error });
  }
});

// ==================== TODOS API ==================== //

// Get all todos
app.get("/todos", async (req: Request, res: Response) => {
  try {
    const { rows } = await pool.query("SELECT * FROM public.todos ORDER BY id");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error });
  }
});

// Create todo
app.post("/todos", async (req: Request, res: Response) => {
  const { user_id, title, description, completed, due_date } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO public.todos(user_id, title, description, completed, due_date)
       VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [user_id, title, description, completed, due_date]
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error });
  }
});

// Update todo
app.put("/todos/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, description, completed, due_date } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE public.todos
       SET title=$1, description=$2, completed=$3, due_date=$4, updated_at=NOW()
       WHERE id=$5 RETURNING *`,
      [title, description, completed, due_date, id]
    );
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error });
  }
});

// Delete todo
app.delete("/todos/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM public.todos WHERE id=$1", [id]);
    res.json({ success: true, message: "Todo deleted" });
  } catch (error) {
    res.status(500).json({ error });
  }
});

// Root route
app.get("/", (req: Request, res: Response) => {
  res.send("Hello World web developer Ratul!");
});

// Start server
app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
