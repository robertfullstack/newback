const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");

const app = express();
app.use(cors());
app.use(express.json());

// 🔌 Conexão com MySQL
const db = mysql.createConnection({
    host: "ballast.proxy.rlwy.net",
    port: 46910,
    user: "root",
    password: "CYIykbljzMNSdYzPjeMTbhCDtCEGuAqZ",
    database: "railway"
});

// 🟢 Teste da conexão com MySQL
db.connect((err) => {
    if (err) {
        console.error("❌ Erro ao conectar no MySQL:", err);
    } else {
        console.log("🟢 MySQL conectado com sucesso!");
    }
});

app.post("/solicitar", (req, res) => {
    const dados = req.body;

    const sql = `
    INSERT INTO solicitacoes (
      usuario, categoria, loja, nomeGerente, origem, destino, rotaEnvio, volume, valor,
      motivo, nomeMalUso, cargoMalUso, defeitoMalUso, ocorrenciaMalUso,
      codigoBarras, produtoCodigo, produtoDescricao, produtoFinial,
      status, statusFiscal, aprovadoPorFiscal, dataAprovacaoFiscal,
      documentoSolicitanteBase64, nomeDocumentoSolicitante, data, registro
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

    const values = [
        dados.usuario, dados.categoria, dados.loja, dados.nomeGerente, dados.origem,
        dados.destino, dados.rotaEnvio, dados.volume, dados.valor,
        dados.motivo, dados.nomeMalUso, dados.cargoMalUso, dados.defeitoMalUso, dados.ocorrenciaMalUso,
        dados.codigoBarras, dados.produtoCodigo, dados.produtoDescricao, dados.produtoFinial,
        "Pendente", "Em análise", null, null,
        dados.documentoSolicitanteBase64, dados.nomeDocumentoSolicitante,
        new Date(), dados.registro
    ];

    db.query(sql, values, (err) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ erro: "Erro ao salvar solicitação" });
        }
        res.json({ mensagem: "Solicitação enviada com sucesso!" });
    });
});

app.post("/consultar", (req, res) => {
    const { usuario, categoria } = req.body;

    console.log("Recebido na API:", usuario, categoria);

    let sql;
    let values = [];

    // 🟢 SUPERVISOR — vê tudo
    if (categoria && categoria.toLowerCase() === "supervisor") {
        sql = `SELECT * FROM solicitacoes ORDER BY id DESC`;
    }

    // 🟡 OPERAÇÕES — vê pendentes + aprovadas
    else if (categoria && categoria.toLowerCase() === "operacoes") {
        sql = `SELECT * FROM solicitacoes 
               WHERE status = 'Pendente' 
               OR status = 'Aprovado'
               ORDER BY id DESC`;
    }

    // 🔵 Usuário comum — vê só as dele
    else {
        sql = `SELECT * FROM solicitacoes WHERE usuario = ? ORDER BY id DESC`;
        values = [usuario];
    }

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("Erro ao consultar:", err);
            return res.status(500).json({ erro: "Erro ao consultar solicitações." });
        }
        res.json(result);
    });
});



app.post("/atualizar-status", (req, res) => {
    const { id, status } = req.body;

    if (!id || !status) {
        return res.status(400).json({ erro: "ID e status são obrigatórios" });
    }

    const sql = "UPDATE solicitacoes SET status = ? WHERE id = ?";
    db.query(sql, [status, id], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ erro: "Erro ao atualizar status" });
        }
        res.json({ mensagem: `Status atualizado para ${status}` });
    });
});


// 🎯 Rota para verificar se API está funcionando
app.get("/", (req, res) => {
    res.send("API funcionando 🚀");
});

// ➕ Cadastrar novo usuário
app.post("/addUsuario", (req, res) => {
    const { nome, senha, categoria, loja } = req.body;

    if (!nome || !senha || !categoria || !loja) {
        return res.status(400).json({ erro: "Preencha todos os campos" });
    }

    db.query(
        "INSERT INTO usuarios (nome, senha, categoria, loja) VALUES (?, ?, ?, ?)",
        [nome, senha, categoria, loja],
        (err, result) => {
            if (err) {
                console.error("Erro ao salvar no banco:", err);
                return res.status(500).json({ erro: "Erro no servidor" });
            }
            res.json({ mensagem: "Usuário cadastrado com sucesso!" });
        }
    );
});


// 🔐 LOGIN
app.post("/login", (req, res) => {
    const { nome, senha } = req.body;

    if (!nome || !senha) {
        return res.status(400).json({ erro: "Envie nome e senha" });
    }

    db.query(
        "SELECT * FROM usuarios WHERE nome = ? AND senha = ?",
        [nome, senha],
        (err, rows) => {
            if (err) {
                console.error("Erro no banco:", err);
                return res.status(500).json({ erro: "Erro no servidor" });
            }

            if (rows.length === 0) {
                return res.status(401).json({ erro: "Usuário ou senha inválidos" });
            }

            return res.json(rows[0]);
        }
    );
});

// 🚀 Inicializa o servidor
const PORT = 3001;
app.listen(PORT, () => {
    console.log(`🚀 API rodando na porta ${PORT}`);
});
