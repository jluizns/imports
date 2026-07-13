import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

// Configura o CORS para aceitar requisições do seu local e, no futuro, da URL da Vercel
app.use(cors({
  origin: '*' 
}));
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Configuração de conexão MySQL resiliente para a Aiven
let pool;
if (process.env.DATABASE_URL) {
  try {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ssl: {
        rejectUnauthorized: false // Necessário para conexões seguras com a Aiven em ambientes de nuvem (Render)
      }
    });
    console.log("📦 Conexão com o MySQL configurada!");
  } catch (err) {
    console.error("❌ Erro ao configurar o pool do MySQL:", err.message);
  }
} else {
  console.log("⚠️ DATABASE_URL não encontrada. Servidor rodando sem banco de dados configurado.");
}

// ==================== ROTAS DE PRODUTOS ====================

// Listar todos os produtos
app.get('/api/produtos', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM produtos ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar produtos no banco de dados.' });
  }
});

// Cadastrar novo produto
app.post('/api/produtos', async (req, res) => {
  const { nome, categoria, quantidade, compra, venda } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO produtos (nome, categoria, quantidade, compra, venda) VALUES (?, ?, ?, ?, ?)',
      [nome, categoria, quantidade, compra, venda]
    );
    res.status(201).json({ id: result.insertId, nome, categoria, quantidade, compra, venda });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao cadastrar produto.' });
  }
});

// Remover produto do estoque
app.delete('/api/produtos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM produtos WHERE id = ?', [id]);
    res.json({ message: 'Produto removido com sucesso.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao remover produto.' });
  }
});

// ==================== ROTAS DE VENDAS ====================

// Listar histórico de vendas
app.get('/api/vendas', async (req, res) => {
  try {
    const query = `
      SELECT vendas.*, produtos.nome AS nomeProduto, produtos.compra AS valorCompra
      FROM vendas
      LEFT JOIN produtos ON vendas.produtoId = produtos.id
      ORDER BY vendas.id DESC
    `;
    const [rows] = await pool.query(query);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar histórico de vendas.' });
  }
});

// Registrar nova venda (Abate 1 unidade do estoque automaticamente)
app.post('/api/vendas', async (req, res) => {
  const { produtoId, cliente, valorVenda, data } = req.body;

  try {
    // 1. Verificar se o produto existe e tem estoque
    const [produtos] = await pool.query('SELECT quantidade FROM produtos WHERE id = ?', [produtoId]);
    
    if (produtos.length === 0) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    const produto = produtos[0];
    if (produto.quantidade < 1) {
      return res.status(400).json({ error: 'Este produto está esgotado no estoque.' });
    }

    // 2. Registrar a venda
    const [result] = await pool.query(
      'INSERT INTO vendas (produtoId, cliente, valorVenda, data) VALUES (?, ?, ?, ?)',
      [produtoId, cliente, valorVenda, data]
    );

    // 3. Atualizar estoque do produto (-1 unidade)
    await pool.query('UPDATE produtos SET quantidade = quantidade - 1 WHERE id = ?', [produtoId]);

    res.status(201).json({ id: result.insertId, produtoId, cliente, valorVenda, data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao registrar venda.' });
  }
});

// Cancelar/Remover registro de venda (Devolve 1 unidade ao estoque automaticamente)
app.delete('/api/vendas/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [vendas] = await pool.query('SELECT produtoId FROM vendas WHERE id = ?', [id]);
    
    if (vendas.length > 0) {
      const venda = vendas[0];
      await pool.query('UPDATE produtos SET quantidade = quantidade + 1 WHERE id = ?', [venda.produtoId]);
    }

    await pool.query('DELETE FROM vendas WHERE id = ?', [id]);
    res.json({ message: 'Venda removida e estoque restaurado.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao remover registro de venda.' });
  }
});

// Rota de Status (Excelente para o Render monitorar se o backend está ativo)
app.get('/status', (req, res) => {
  res.json({ status: "online", database: pool ? "connected" : "disconnected" });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});