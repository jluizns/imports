import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { DollarSign, Wallet, PlusCircle, Search, Trash2, Tag, ShoppingCart, Package, User, Calendar, TrendingUp } from 'lucide-react';

const API_URL = 'https://imports-4l1v.onrender.com/api';

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState('estoque');
  const [produtos, setProdutos] = useState([]);
  const [vendas, setVendas] = useState([]);

  // FORMULÁRIO DE PRODUTO (ESTOQUE)
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [compra, setCompra] = useState('');
  const [venda, setVenda] = useState('');
  const [buscaEstoque, setBuscaEstoque] = useState('');

  // FORMULÁRIO DE VENDA
  const [vendaProdutoId, setVendaProdutoId] = useState('');
  const [vendaCliente, setVendaCliente] = useState('');
  const [vendaValor, setVendaValor] = useState('');
  const [vendaData, setVendaData] = useState(new Date().toISOString().split('T')[0]);
  const [buscaVendas, setBuscaVendas] = useState('');

  // CARREGAR DADOS DO BANCO DE DADOS
  const carregarDados = async () => {
    try {
      const resProdutos = await axios.get(`${API_URL}/produtos`);
      const resVendas = await axios.get(`${API_URL}/vendas`);
      setProdutos(resProdutos.data);
      setVendas(resVendas.data);
    } catch (error) {
      console.error("Erro ao carregar dados do banco:", error);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  // CÁLCULOS DO DASHBOARD
  const totalInvestidoEstoque = produtos.reduce((acc, p) => acc + (Number(p.quantidade) * Number(p.compra)), 0);
  const lucroRealVendas = vendas.reduce((acc, v) => acc + (Number(v.valorVenda) - Number(v.valorCompra)), 0);

  // ADICIONAR PRODUTO NO BANCO
  const handleAdicionarProduto = async (e) => {
    e.preventDefault();
    if (!nome || !categoria || !quantidade || !compra || !venda) {
      alert("Por favor, preencha todos os campos do produto.");
      return;
    }

    try {
      const novo = { 
        nome: String(nome).trim(), 
        categoria: String(categoria).trim(), 
        quantidade: Number(quantidade), 
        compra: Number(compra), 
        venda: Number(venda) 
      };
      await axios.post(`${API_URL}/produtos`, novo);
      await carregarDados();
      setNome(''); setCategoria(''); setQuantidade(''); setCompra(''); setVenda('');
    } catch (error) {
      alert("Erro ao salvar o produto no banco.");
    }
  };

  // REGISTRAR VENDA NO BANCO
  const handleRegistrarVenda = async (e) => {
    e.preventDefault();
    if (!vendaProdutoId || !vendaCliente || !vendaValor || !vendaData) {
      alert("Por favor, preencha todos os campos da venda.");
      return;
    }

    const produtoSelecionado = produtos.find(p => p.id === parseInt(vendaProdutoId));
    if (!produtoSelecionado || produtoSelecionado.quantidade < 1) {
      alert("Atenção! Esse produto está esgotado no estoque.");
      return;
    }

    try {
      const novaVenda = {
        produtoId: parseInt(vendaProdutoId),
        cliente: String(vendaCliente).trim(),
        valorVenda: Number(vendaValor),
        data: vendaData
      };
      await axios.post(`${API_URL}/vendas`, novaVenda);
      await carregarDados();
      setVendaProdutoId(''); setVendaCliente(''); setVendaValor('');
    } catch (error) {
      alert("Erro ao registrar a venda.");
    }
  };

  // DELETAR DO BANCO
  const handleDeletarProduto = async (id) => {
    if (confirm("Deseja mesmo remover este produto do estoque?")) {
      try {
        await axios.delete(`${API_URL}/produtos/${id}`);
        await carregarDados();
      } catch (error) {
        alert("Erro ao deletar o produto.");
      }
    }
  };

  const handleDeletarVenda = async (id) => {
    if (confirm("Deseja mesmo remover o registro desta venda?")) {
      try {
        await axios.delete(`${API_URL}/vendas/${id}`);
        await carregarDados();
      } catch (error) {
        alert("Erro ao deletar o registro de venda.");
      }
    }
  };

  const produtosFiltrados = produtos.filter(p => 
    p.nome.toLowerCase().includes(buscaEstoque.toLowerCase()) || 
    p.categoria.toLowerCase().includes(buscaEstoque.toLowerCase())
  );

  const vendasFiltradas = vendas.filter(v => 
    v.cliente.toLowerCase().includes(buscaVendas.toLowerCase()) || 
    (v.nomeProduto && v.nomeProduto.toLowerCase().includes(buscaVendas.toLowerCase())) ||
    v.data.includes(buscaVendas)
  );

  return (
    <div className="min-h-screen font-sans antialiased bg-slate-950 text-slate-100">
      {/* HEADER RESPONSIVO */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900/50 backdrop-blur">
        <div className="flex flex-col items-center justify-between gap-4 px-4 py-4 mx-auto max-w-7xl sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="p-2 font-bold rounded-lg bg-cyan-500 text-slate-950">A&E</div>
            <h1 className="text-xl font-bold tracking-wider">IMPORTS <span className="text-xs font-normal text-cyan-400">| SISTEMA</span></h1>
          </div>
          
          <div className="flex justify-center w-full p-1 border bg-slate-950 rounded-xl border-slate-800 sm:w-auto">
            <button 
              onClick={() => setAbaAtiva('estoque')} 
              className={`flex-1 sm:flex-initial px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 ${abaAtiva === 'estoque' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Package size={16} /> Estoque
            </button>
            <button 
              onClick={() => setAbaAtiva('vendas')} 
              className={`flex-1 sm:flex-initial px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 ${abaAtiva === 'vendas' ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <ShoppingCart size={16} /> Vendas
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 mx-auto max-w-7xl md:py-8">
        {/* CARDS DE RESUMO DO DASHBOARD */}
        <div className="grid grid-cols-1 gap-4 mb-8 sm:grid-cols-2">
          <div className="flex items-center gap-4 p-4 border bg-slate-900 rounded-xl border-slate-800">
            <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400">
              <Wallet size={24} />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase">Total Investido (Estoque)</p>
              <p className="text-2xl font-bold text-slate-100">R$ {totalInvestidoEstoque.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 border bg-slate-900 rounded-xl border-slate-800">
            <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase">Lucro Real (Vendas)</p>
              <p className="text-2xl font-bold text-emerald-400">R$ {lucroRealVendas.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* CONTEÚDO DA ABA DE ESTOQUE */}
        {abaAtiva === 'estoque' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Formulário Novo Produto */}
            <div className="p-5 border bg-slate-900 rounded-xl border-slate-800 h-fit">
              <h2 className="flex items-center gap-2 mb-4 text-lg font-bold text-slate-200">
                <PlusCircle className="text-cyan-400" size={20} /> Cadastrar Produto
              </h2>
              <form onSubmit={handleAdicionarProduto} className="space-y-4">
                <div>
                  <label className="block mb-1 text-xs text-slate-400 uppercase">Nome do Produto</label>
                  <input type="text" value={nome} onChange={e => setNome(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500" placeholder="Ex: iPhone 13 Pro Max" />
                </div>
                <div>
                  <label className="block mb-1 text-xs text-slate-400 uppercase">Categoria</label>
                  <input type="text" value={categoria} onChange={e => setCategoria(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500" placeholder="Ex: Smartphones" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1 text-xs text-slate-400 uppercase">Qtd</label>
                    <input type="number" value={quantidade} onChange={e => setQuantidade(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500" placeholder="10" />
                  </div>
                  <div>
                    <label className="block mb-1 text-xs text-slate-400 uppercase">Compra (R$)</label>
                    <input type="number" step="0.01" value={compra} onChange={e => setCompra(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500" placeholder="5000" />
                  </div>
                  <div>
                    <label className="block mb-1 text-xs text-slate-400 uppercase">Venda (R$)</label>
                    <input type="number" step="0.01" value={venda} onChange={e => setVenda(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500" placeholder="6500" />
                  </div>
                </div>
                <button type="submit" className="w-full py-3 mt-2 text-sm font-bold transition-all rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400">
                  Adicionar ao Estoque
                </button>
              </form>
            </div>

            {/* Listagem do Estoque */}
            <div className="p-5 border bg-slate-900 rounded-xl border-slate-800 lg:col-span-2">
              <div className="flex flex-col gap-4 mb-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold text-slate-200">Produtos no Estoque</h2>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
                  <input 
                    type="text" 
                    value={buscaEstoque} 
                    onChange={e => setBuscaEstoque(e.target.value)}
                    placeholder="Buscar produto ou categoria..." 
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 sm:w-64"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg border-slate-800">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-xs border-b bg-slate-950 border-slate-800 text-slate-400">
                      <th className="p-3">Produto</th>
                      <th className="p-3">Categoria</th>
                      <th className="p-3">Qtd</th>
                      <th className="p-3">Compra</th>
                      <th className="p-3">Venda</th>
                      <th className="p-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-slate-800">
                    {produtosFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-slate-500">Nenhum produto cadastrado ou encontrado.</td>
                      </tr>
                    ) : (
                      produtosFiltrados.map(p => (
                        <tr key={p.id} className="hover:bg-slate-800/30">
                          <td className="p-3 font-semibold text-slate-200">{p.nome}</td>
                          <td className="p-3 text-slate-400">{p.categoria}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${p.quantidade < 3 ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-800 text-slate-300'}`}>
                              {p.quantidade} un
                            </span>
                          </td>
                          <td className="p-3 font-mono text-slate-300">R$ {Number(p.compra).toFixed(2)}</td>
                          <td className="p-3 font-mono text-cyan-400">R$ {Number(p.venda).toFixed(2)}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleDeletarProduto(p.id)} className="p-1.5 transition-colors rounded text-rose-500 hover:bg-rose-500/10">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CONTEÚDO DA ABA DE VENDAS */}
        {abaAtiva === 'vendas' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Formulário Nova Venda */}
            <div className="p-5 border bg-slate-900 rounded-xl border-slate-800 h-fit">
              <h2 className="flex items-center gap-2 mb-4 text-lg font-bold text-slate-200">
                <ShoppingCart className="text-emerald-400" size={20} /> Registrar Venda
              </h2>
              <form onSubmit={handleRegistrarVenda} className="space-y-4">
                <div>
                  <label className="block mb-1 text-xs text-slate-400 uppercase">Selecionar Produto</label>
                  <select 
                    value={vendaProdutoId} 
                    onChange={e => {
                      setVendaProdutoId(e.target.value);
                      const prod = produtos.find(p => p.id === parseInt(e.target.value));
                      if (prod) setVendaValor(prod.venda);
                    }} 
                    className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">Selecione um item...</option>
                    {produtos.map(p => (
                      <option key={p.id} value={p.id} disabled={p.quantidade < 1}>
                        {p.nome} ({p.quantidade} un disponíveis)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-xs text-slate-400 uppercase">Nome do Cliente</label>
                  <input type="text" value={vendaCliente} onChange={e => setVendaCliente(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500" placeholder="Ex: Maria Oliveira" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 text-xs text-slate-400 uppercase">Valor de Venda (R$)</label>
                    <input type="number" step="0.01" value={vendaValor} onChange={e => setVendaValor(e.target.value)} className="w-full p-2.5 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500" placeholder="0.00" />
                  </div>
                  <div>
                    <label className="block mb-1 text-xs text-slate-400 uppercase">Data</label>
                    <input type="date" value={vendaData} onChange={e => setVendaData(e.target.value)} className="w-full p-2 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-100" />
                  </div>
                </div>
                <button type="submit" className="w-full py-3 mt-2 text-sm font-bold transition-all rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400">
                  Confirmar Venda
                </button>
              </form>
            </div>

            {/* Listagem do Histórico de Vendas */}
            <div className="p-5 border bg-slate-900 rounded-xl border-slate-800 lg:col-span-2">
              <div className="flex flex-col gap-4 mb-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold text-slate-200">Histórico de Vendas</h2>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
                  <input 
                    type="text" 
                    value={buscaVendas} 
                    onChange={e => setBuscaVendas(e.target.value)}
                    placeholder="Buscar por cliente, produto ou data..." 
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 sm:w-64"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border rounded-lg border-slate-800">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-xs border-b bg-slate-950 border-slate-800 text-slate-400">
                      <th className="p-3">Data</th>
                      <th className="p-3">Cliente</th>
                      <th className="p-3">Produto Vendido</th>
                      <th className="p-3 text-right">Valor Venda</th>
                      <th className="p-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-slate-800">
                    {vendasFiltradas.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-500">Nenhuma venda registrada ou encontrada.</td>
                      </tr>
                    ) : (
                      vendasFiltradas.map(v => (
                        <tr key={v.id} className="hover:bg-slate-800/30">
                          <td className="p-3 text-slate-400">{v.data.split('-').reverse().join('/')}</td>
                          <td className="p-3 font-medium text-slate-200">{v.cliente}</td>
                          <td className="p-3 text-slate-300">{v.nomeProduto || `Item #${v.produtoId}`}</td>
                          <td className="p-3 text-right font-mono text-emerald-400 font-semibold">R$ {Number(v.valorVenda).toFixed(2)}</td>
                          <td className="p-3 text-center">
                            <button onClick={() => handleDeletarVenda(v.id)} className="p-1.5 transition-colors rounded text-rose-500 hover:bg-rose-500/10">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}