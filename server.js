const express = require("express");
const bodyParser = require("body-parser");
const { Pool } = require("pg");

const app = express();

app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));

app.use(express.static("public"));

app.get("/", (req,res)=>{
    res.sendFile(__dirname + "/public/index.html");
});

// ================= POSTGRES RENDER =================

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

pool.connect((err) => {
    if (err) {
        console.log("ERRO AO CONECTAR POSTGRES");
        console.log(err);
    } else {
        console.log(" CONECTADO AO POSTGRES RENDER");
    }
});


// ================= ROTAS =================

// LISTAR
app.get("/tarefas", async (req, res) => {
    const result = await pool.query("SELECT * FROM tarefas ORDER BY ordem ASC");
    res.json(result.rows);
});


// ADICIONAR
app.post("/add", async (req, res) => {
    const { nome, custo, data_limite } = req.body;

    try {
        const ordemResult = await pool.query("SELECT MAX(ordem) FROM tarefas");
        let ordem = ordemResult.rows[0].max;

        if (!ordem) ordem = 1;
        else ordem++;

        await pool.query(
            "INSERT INTO tarefas (nome, custo, data_limite, ordem) VALUES ($1,$2,$3,$4)",
            [nome, custo, data_limite, ordem]
        );

        return res.json({ sucesso: true });

    } catch (err) {

        console.log("ERRO INSERT:", err);

        if (err.code === "23505") {
            return res.json({ erro: "Tarefa idêntica já cadastrada" });
        }

        return res.status(500).json({ erro: "Erro ao salvar tarefa" });
    }
});


// EXCLUIR
app.delete("/delete/:id", async (req, res) => {
    const id = req.params.id;

    await pool.query("DELETE FROM tarefas WHERE id_tarefa=$1", [id]);

    res.json({ ok: true });
});


// EDITAR
app.put("/update/:id", async (req,res)=>{
    const id = req.params.id;
    const {nome,custo,data_limite} = req.body;

    try{
        await pool.query(
            "UPDATE tarefas SET nome=$1, custo=$2, data_limite=$3 WHERE id_tarefa=$4",
            [nome,custo,data_limite,id]
        );

        res.json({ok:true});

    }catch(err){
        console.log(err);
        res.status(500).json({erro:"erro editar"});
    }
});


// SUBIR
app.put("/subir/:id", async (req,res)=>{
    const id = req.params.id;

    try{
        await pool.query("BEGIN");

        const atual = await pool.query(
            "SELECT * FROM tarefas WHERE id_tarefa=$1 FOR UPDATE",[id]
        );

        if(atual.rows.length === 0){
            await pool.query("ROLLBACK");
            return res.json({ok:false});
        }

        const ordemAtual = atual.rows[0].ordem;

        const acima = await pool.query(
            "SELECT * FROM tarefas WHERE ordem < $1 ORDER BY ordem DESC LIMIT 1 FOR UPDATE",
            [ordemAtual]
        );

        if(acima.rows.length === 0){
            await pool.query("COMMIT");
            return res.json({ok:true});
        }

        const idAcima = acima.rows[0].id_tarefa;
        const ordemAcima = acima.rows[0].ordem;

        await pool.query("UPDATE tarefas SET ordem=$1 WHERE id_tarefa=$2",[ordemAcima,id]);
        await pool.query("UPDATE tarefas SET ordem=$1 WHERE id_tarefa=$2",[ordemAtual,idAcima]);

        await pool.query("COMMIT");
        res.json({ok:true});

    }catch(err){
        await pool.query("ROLLBACK");
        console.log(err);
        res.status(500).json({erro:"erro subir"});
    }
});


// DESCER
app.put("/descer/:id", async (req,res)=>{
    const id = req.params.id;

    try{
        await pool.query("BEGIN");

        const atual = await pool.query(
            "SELECT * FROM tarefas WHERE id_tarefa=$1 FOR UPDATE",[id]
        );

        if(atual.rows.length === 0){
            await pool.query("ROLLBACK");
            return res.json({ok:false});
        }

        const ordemAtual = atual.rows[0].ordem;

        const abaixo = await pool.query(
            "SELECT * FROM tarefas WHERE ordem > $1 ORDER BY ordem ASC LIMIT 1 FOR UPDATE",
            [ordemAtual]
        );

        if(abaixo.rows.length === 0){
            await pool.query("COMMIT");
            return res.json({ok:true});
        }

        const idAbaixo = abaixo.rows[0].id_tarefa;
        const ordemAbaixo = abaixo.rows[0].ordem;

        await pool.query("UPDATE tarefas SET ordem=$1 WHERE id_tarefa=$2",[ordemAbaixo,id]);
        await pool.query("UPDATE tarefas SET ordem=$1 WHERE id_tarefa=$2",[ordemAtual,idAbaixo]);

        await pool.query("COMMIT");
        res.json({ok:true});

    }catch(err){
        await pool.query("ROLLBACK");
        console.log(err);
        res.status(500).json({erro:"erro descer"});
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, ()=>{
 console.log("Servidor rodando");
});
