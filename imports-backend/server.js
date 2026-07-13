import React, { useState, useEffect } from 'react';

// URL do seu Back-end hospedado no Render
const API_URL = 'https://imports-4l1v.onrender.com/api';

export default function App() {
  const [produtos, setProdutos] = useState([]);
  const [vendas, setVendas] = useState([]);
  
  // States para Formulários
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [compra, setCompra] = useState('');
  const [venda, setVenda] = useState('');

  const [produtoIdVenda, setProdutoIdVenda] = useState('');
  const [cliente, setCliente] = useState('');
  const [valorVenda, setValorVenda] = useState('');

  // Carregar dados ao iniciar a página
  useEffect(() => {
    buscarProdutos();
    buscarVendas();
  }, []);

  const buscarProdutos = async () => {
    try {
      const res = await fetch(`${API_URL}/produtos`);
      const dados = await res.json();
      setProdutos(dados);
    } catch (err) {
      console.error("Erro ao carregar produtos:", err);
    }
  };

  const buscarVendas = async () => {
    try {
      const res = await fetch(`${API_URL}/vendas`);
      const dados = await res.json();
      setVendas(dados);
    } catch (err) {
      console.error("Erro ao carregar vendas:", err);
    }
  };

  const cadastrarProduto = async (e) => {
    e.preventDefault();
    if (!nome || !categoria || !quantidade || !compra || !venda) return;

    try {
      const res = await fetch(`${API_URL}/produtos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome,
          categoria,
          quantidade: parseInt(quantidade),
          compra: parseFloat(compra),
          venda: parseFloat(venda)
        })
      });

      if (res.ok) {
        setNome('');
        setCategoria('');
        setQuantidade('');
        setCompra('');
        setVenda('');
        buscarProdutos();
      }
    } catch (err) {
      console.error("Erro ao cadastrar produto:", err);
    }
  };

  const removerProduto = async (id) => {
    if (!confirm("Deseja realmente excluir este produto?")) return;
    try {
      await fetch(`${API_URL}/produtos/${id}`, { method: 'DELETE' });
      buscarProdutos();
    } catch (err) {
      console.error("Erro ao remover produto:", err);
    }
  };

  const realizarVenda = async (e) => {
    e.preventDefault();
    if (!produtoIdVenda || !cliente || !valorVenda) return;

    const dataAtual = new Date().toLocaleDateString('pt-BR');

    try {
      const res = await fetch(`${API_URL}/vendas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          produtoId: parseInt(produtoIdVenda),
          cliente,
          valorVenda: parseFloat(valorVenda),
          data: dataAtual
        })
      });

      if (res.ok) {
        setProdutoIdVenda('');
        setCliente('');
        setValorVenda('');
        buscarProdutos();
        buscarVendas();
      } else {
        const erro = await res.json();
        alert(erro.error || "Erro ao realizar venda.");
      }
    } catch (err) {
      console.error("Erro ao registrar venda:", err);
    }
  };

  const cancelarVenda = async (id) => {
    if (!confirm("Deseja cancelar esta venda? O produto retornará ao estoque.")) return;
    try {
      await fetch(`${API_URL}/vendas/${id}`, { method: 'DELETE' });
      buscarProdutos();
      buscarVendas();
    } catch (err) {
      console.error("Erro ao cancelar venda:", err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <header className="max-w-6xl mx-auto mb-8 border-b border-slate-800 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
          IMPORTS CONTROL
        </h1>
        <p className="text-slate-400 text-sm mt-1">Gerenciamento de Estoque & Vendas na Nuvem</p>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* COLUNA DA ESQUERDA: CADASTROS */}
        <div className="space-y-8 md:col-span-1">
          {/* Form Novo Produto */}
          <section className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
            <h2 className="text-lg font-semibold text-emerald-400 mb-4">Novo Produto</h2>
            <form onSubmit={cadastrarProduto} className="space-y-4">
              <input 
                type="text" placeholder="Nome do Produto" value={nome} onChange={e => setNome(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition"
              />
              <input 
                type="text" placeholder="Categoria (ex: Perfume, Celular)" value={categoria} onChange={e => setCategoria(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition"
              />
              <input 
                type="number" placeholder="Quantidade" value={quantidade} onChange={e => setQuantidade(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition"
              />
              <div className="grid grid-cols-2 gap-4">
                <input 
                  type="number" step="0.01" placeholder="R$ Compra" value={compra} onChange={e => setCompra(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition"
                />
                <input 
                  type="number" step="0.01" placeholder="R$ Venda" value={venda} onChange={e => setVenda(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
              <button className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 rounded-lg text-sm transition shadow-lg shadow-emerald-500/20">
                Adicionar ao Estoque
              </button>
            </form>
          </section>

          {/* Form Nova Venda */}
          <section className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
            <h2 className="text-lg font-semibold text-cyan-400 mb-4">Registrar Venda</h2>
            <form onSubmit={realizarVenda} className="space-y-4">
              <select 
                value={produtoIdVenda} onChange={e => setProdutoIdVenda(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-400 focus:outline-none focus:border-cyan-500 transition"
              >
                <option value="">Selecione o Produto...</option>
                {produtos.map(p => (
                  <option key={p.id} value={p.id} disabled={p.quantidade === 0}>
                    {p.nome} ({p.quantidade} un. em estoque)
                  </option>
                ))}
              </select>
              <input 
                type="text" placeholder="Nome do Cliente" value={cliente} onChange={e => setCliente(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition"
              />
              <input 
                type="number" step="0.01" placeholder="Valor Cobrado (R$)" value={valorVenda} onChange={e => setValorVenda(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition"
              />
              <button className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold py-2.5 rounded-lg text-sm transition shadow-lg shadow-cyan-500/20">
                Confirmar Venda
              </button>
            </form>
          </section>
        </div>

        {/* COLUNA DA DIREITA: TABELAS */}
        <div className="space-y-8 md:col-span-2">
          {/* Painel do Estoque */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl overflow-hidden">
            <h2 className="text-lg font-semibold text-slate-200 mb-4 flex justify-between items-center">
              <span>📦 Estoque Disponível</span>
              <span className="text-xs text-slate-500">{produtos.length} cadastrados</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-3 px-2">Produto</th>
                    <th className="py-3 px-2">Categoria</th>
                    <th className="py-3 px-2 text-center">Qtd</th>
                    <th className="py-3 px-2">Compra/Venda</th>
                    <th className="py-3 px-2 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {produtos.map(p => (
                    <tr key={p.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition">
                      <td className="py-4 px-2 font-medium text-white">{p.nome}</td>
                      <td className="py-4 px-2 text-slate-400">{p.categoria}</td>
                      <td className={`py-4 px-2 text-center font-bold ${p.quantidade > 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                        {p.quantidade}
                      </td>
                      <td className="py-4 px-2 text-xs">
                        <span className="text-red-400">R$ {parseFloat(p.compra).toFixed(2)}</span>
                        <span className="mx-1 text-slate-600">|</span>
                        <span className="text-emerald-400 font-medium">R$ {parseFloat(p.venda).toFixed(2)}</span>
                      </td>
                      <td className="py-4 px-2 text-center">
                        <button onClick={() => removerProduto(p.id)} className="text-xs text-rose-500 hover:underline">
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Histórico de Vendas */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-200 mb-4 flex justify-between items-center">
              <span>💰 Histórico de Vendas</span>
              <span className="text-xs text-slate-500">{vendas.length} transações</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-3 px-2">Produto</th>
                    <th className="py-3 px-2">Cliente</th>
                    <th className="py-3 px-2">Data</th>
                    <th className="py-3 px-2">Venda (Lucro)</th>
                    <th className="py-3 px-2 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {vendas.map(v => {
                    const lucro = parseFloat(v.valorVenda) - parseFloat(v.valorCompra || 0);
                    return (
                      <tr key={v.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition">
                        <td className="py-4 px-2 text-white">{v.nomeProduto || 'Produto Removido'}</td>
                        <td className="py-4 px-2 text-slate-400">{v.cliente}</td>
                        <td className="py-4 px-2 text-slate-500 text-xs">{v.data}</td>
                        <td className="py-4 px-2 text-xs">
                          <span className="font-semibold text-emerald-400">R$ {parseFloat(v.valorVenda).toFixed(2)}</span>
                          <span className="block text-[10px] text-slate-500">
                            Lucro: +R$ {lucro.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-4 px-2 text-center">
                          <button onClick={() => cancelarVenda(v.id)} className="text-xs text-slate-500 hover:text-rose-500">
                            Cancelar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        
      </main>
    </div>
  );
}