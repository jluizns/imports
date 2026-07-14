import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());

const PORT = process.env.PORT || 3000;

let pool;
if (process.env.DATABASE_URL) {
  try {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ssl: { rejectUnauthorized: false }
    });
    console.log("📦 Conexão com o MySQL configurada!");
  } catch (err) {
    console.error("❌ Erro ao configurar o pool do MySQL:", err.message);
  }
} else {
  console.log("⚠️ DATABASE_URL não encontrada.");
}

// ==================== ROTAS DE PRODUTOS ====================

app.get('/api/produtos', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM produtos ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao buscar produtos.' });
  }
});

app.post('/api/produtos', async (req, res) => {
  const { nome, categoria, quantidade, compra, venda } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO produtos (nome, categoria, quantidade, compra, venda) VALUES (?, ?, ?, ?, ?)',
      [String(nome).trim(), String(categoria).trim(), Number(quantidade), Number(compra), Number(venda)]
    );
    res.status(201).json({ id: result.insertId, nome, categoria, quantidade, compra, venda });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao cadastrar produto.' });
  }
});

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

app.post('/api/vendas', async (req, res) => {
  const { produtoId, cliente, valorVenda, quantidade, data } = req.body;
  const qtdVenda = Number(quantidade) || 1;

  try {
    // 1. Verificar estoque disponível
    const [produtos] = await pool.query('SELECT quantidade FROM produtos WHERE id = ?', [produtoId]);
    
    if (produtos.length === 0) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    const produto = produtos[0];
    if (produto.quantidade < qtdVenda) {
      return res.status(400).json({ error: `Estoque insuficiente. Disponível: ${produto.quantidade}` });
    }

    // 2. Registrar a venda (Garante que a quantidade vendida seja gravada na tabela vendas)
    const [result] = await pool.query(
      'INSERT INTO vendas (produtoId, cliente, valorVenda, quantidade, data) VALUES (?, ?, ?, ?, ?)',
      [parseInt(produtoId), String(cliente).trim(), Number(valorVenda), qtdVenda, data]
    );

    // 3. Abater o estoque na quantidade correta
    await pool.query('UPDATE produtos SET quantidade = quantidade - ? WHERE id = ?', [qtdVenda, produtoId]);

    res.status(201).json({ id: result.insertId, produtoId, cliente, valorVenda, quantidade: qtdVenda, data });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao registrar venda.' });
  }
});

app.delete('/api/vendas/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Busca a venda para saber qual produto e a quantidade exata a ser estornada
    const [vendas] = await pool.query('SELECT produtoId, quantidade FROM vendas WHERE id = ?', [id]);
    
    if (vendas.length > 0) {
      const venda = vendas[0];
      const qtdEstorno = Number(venda.quantidade) || 1;
      await pool.query('UPDATE produtos SET quantidade = quantidade + ? WHERE id = ?', [qtdEstorno, venda.produtoId]);
    }

    await pool.query('DELETE FROM vendas WHERE id = ?', [id]);
    res.json({ message: 'Venda removida e estoque restaurado.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao remover registro de venda.' });
  }
});

app.get('/status', (req, res) => {
  res.json({ status: "online", database: pool ? "connected" : "disconnected" });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});