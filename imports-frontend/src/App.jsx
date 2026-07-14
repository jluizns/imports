import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  DollarSign, Wallet, PlusCircle, Search, Trash2, ShoppingCart, 
  Package, TrendingUp, ChevronDown, ChevronUp, Loader2, AlertCircle, CheckCircle2 
} from 'lucide-react';

const API_URL = 'https://imports-4l1v.onrender.com/api';

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState('estoque');
  const [produtos, setProdutos] = useState([]);
  const [vendas, setVendas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  // Estados de controle Mobile (Sanfona para formulários)
  const [mostrarFormEstoque, setMostrarFormEstoque] = useState(false);
  const [mostrarFormVenda, setMostrarFormVenda] = useState(false);

  // Sistema de Toasts Personalizados
  const [toast, setToast] = useState({ exibir: false, mensagem: '', tipo: 'sucesso' });

  // FORMULÁRIO DE PRODUTO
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
  const [vendaQuantidade, setVendaQuantidade] = useState('1');
  const [vendaData, setVendaData] = useState(new Date().toISOString().split('T')[0]);
  const [buscaVendas, setBuscaVendas] = useState('');

  const dispararToast = (mensagem, tipo = 'sucesso') => {
    setToast({ exibir: true, mensagem, tipo });
    setTimeout(() => setToast({ exibir: false, mensagem: '', tipo: 'sucesso' }), 3500);
  };

  const carregarDados = async () => {
    try {
      const [resProdutos, resVendas] = await Promise.all([
        axios.get(`${API_URL}/produtos`),
        axios.get(`${API_URL}/vendas`)
      ]);
      setProdutos(resProdutos.data || []);
      setVendas(resVendas.data || []);
    } catch (error) {
      console.error("Erro de conexão com o banco de dados:", error);
      dispararToast("Erro ao sincronizar dados com o servidor.", "erro");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  // OTIMIZAÇÃO: Memorização dos cálculos de dashboard com fallback defensivo
  const totalInvestidoEstoque = useMemo(() => {
    return produtos.reduce((acc, p) => acc + (Number(p?.quantidade || 0) * Number(p?.compra || 0)), 0);
  }, [produtos]);

  const lucroRealVendas = useMemo(() => {
    return vendas.reduce((acc, v) => {
      const vVenda = Number(v?.valorVenda || 0);
      const vCompra = Number(v?.valorCompra || 0);
      const qtd = Number(v?.quantidade || 1);
      return acc + ((vVenda - vCompra) * qtd);
    }, 0);
  }, [vendas]);

  // OTIMIZAÇÃO: Memorização das filtragens (Zero lag ao digitar no Input)
  const produtosFiltrados = useMemo(() => {
    const termo = buscaEstoque.toLowerCase().trim();
    if (!termo) return produtos;
    return produtos.filter(p => 
      (p?.nome || '').toLowerCase().includes(termo) || 
      (p?.categoria || '').toLowerCase().includes(termo)
    );
  }, [produtos, buscaEstoque]);

  const vendasFiltradas = useMemo(() => {
    const termo = buscaVendas.toLowerCase().trim();
    if (!termo) return vendas;
    return vendas.filter(v => 
      (v?.cliente || '').toLowerCase().includes(termo) || 
      (v?.nomeProduto || '').toLowerCase().includes(termo) ||
      (v?.data || '').includes(termo)
    );
  }, [vendas, buscaVendas]);

  // SUBMIT FORM PRODUTO
  const handleAdicionarProduto = async (e) => {
    e.preventDefault();
    if (!nome || !categoria || !quantidade || !compra || !venda) {
      dispararToast("Preencha todos os campos do produto.", "erro");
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
      dispararToast("Produto adicionado ao estoque!");
      await carregarDados();
      setNome(''); setCategoria(''); setQuantidade(''); setCompra(''); setVenda('');
      setMostrarFormEstoque(false);
    } catch (error) {
      dispararToast("Erro ao salvar o produto.", "erro");
    }
  };

  // SUBMIT FORM VENDA
  const handleRegistrarVenda = async (e) => {
    e.preventDefault();
    const qtd = Number(vendaQuantidade);

    if (!vendaProdutoId || !vendaCliente || !vendaValor || !vendaData || !qtd || qtd < 1) {
      dispararToast("Preencha todos os campos da venda corretamente.", "erro");
      return;
    }

    const produtoSelecionado = produtos.find(p => p.id === parseInt(vendaProdutoId));
    if (!produtoSelecionado) {
      dispararToast("Selecione um produto cadastrado.", "erro");
      return;
    }

    if (produtoSelecionado.quantidade < qtd) {
      dispararToast(`Estoque insuficiente! Apenas ${produtoSelecionado.quantidade} un. em estoque.`, "erro");
      return;
    }

    try {
      const novaVenda = {
        produtoId: parseInt(vendaProdutoId),
        cliente: String(vendaCliente).trim(),
        valorVenda: Number(vendaValor),
        quantidade: qtd,
        data: vendaData
      };
      
      await axios.post(`${API_URL}/vendas`, novaVenda);
      dispararToast("Venda registrada com sucesso!");
      await carregarDados();
      
      setVendaProdutoId(''); 
      setVendaCliente(''); 
      setVendaValor(''); 
      setVendaQuantidade('1');
      setMostrarFormVenda(false);
    } catch (error) {
      dispararToast("Erro ao registrar a venda.", "erro");
    }
  };

  // REMOÇÕES
  const handleDeletarProduto = async (id) => {
    if (confirm("Deseja mesmo remover este produto do estoque?")) {
      try {
        await axios.delete(`${API_URL}/produtos/${id}`);
        dispararToast("Produto removido!");
        await carregarDados();
      } catch (error) {
        dispararToast("Erro ao deletar o produto.", "erro");
      }
    }
  };

  const handleDeletarVenda = async (id) => {
    if (confirm("Deseja mesmo estornar e remover o registro desta venda?")) {
      try {
        await axios.delete(`${API_URL}/vendas/${id}`);
        dispararToast("Venda cancelada e estoque devolvido!");
        await carregarDados();
      } catch (error) {
        dispararToast("Erro ao remover a venda.", "erro");
      }
    }
  };

  return (
    <div className="min-h-screen font-sans antialiased bg-slate-950 text-slate-100 pb-12 relative">
      
      {/* TOAST SYSTEM */}
      {toast.exibir && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3.5 rounded-xl border text-sm font-semibold shadow-2xl transition-all duration-300 animate-bounce ${
          toast.tipo === 'sucesso' 
            ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-300' 
            : 'bg-rose-950/90 border-rose-500/30 text-rose-300'
        }`}>
          {toast.tipo === 'sucesso' ? <CheckCircle2 size={18} className="text-emerald-400" /> : <AlertCircle size={18} className="text-rose-400" />}
          <span>{toast.mensagem}</span>
        </div>
      )}

      {/* HEADER */}
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="flex flex-col items-center justify-between gap-4 px-4 py-4 mx-auto max-w-7xl sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="p-2 font-bold rounded-lg bg-cyan-500 text-slate-950">A&E</div>
            <h1 className="text-xl font-bold tracking-wider">IMPORTS <span className="text-xs font-normal text-cyan-400">| SISTEMA</span></h1>
          </div>
          
          <div className="flex justify-center w-full p-1 border bg-slate-950 rounded-xl border-slate-800 sm:w-auto">
            <button 
              onClick={() => setAbaAtiva('estoque')} 
              className={`flex-1 sm:flex-initial px-5 py-2.5 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${abaAtiva === 'estoque' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Package size={18} /> Estoque
            </button>
            <button 
              onClick={() => setAbaAtiva('vendas')} 
              className={`flex-1 sm:flex-initial px-5 py-2.5 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${abaAtiva === 'vendas' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <ShoppingCart size={18} /> Vendas
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 mx-auto max-w-7xl md:py-8">
        
        {/* DASHBOARD CARDS */}
        <div className="grid grid-cols-1 gap-4 mb-8 sm:grid-cols-2">
          <div className="flex items-center gap-4 p-5 border bg-slate-900 rounded-xl border-slate-800">
            <div className="p-3.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Wallet size={26} />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 uppercase font-medium tracking-wider">Total Investido (Estoque)</p>
              <p className="text-2xl font-black text-slate-100">
                R$ {carregando ? '...' : totalInvestidoEstoque.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-5 border bg-slate-900 rounded-xl border-slate-800">
            <div className="p-3.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingUp size={26} />
            </div>
            <div>
              <p className="text-[11px] text-slate-400 uppercase font-medium tracking-wider">Lucro Real (Vendas)</p>
              <p className="text-2xl font-black text-emerald-400">
                R$ {carregando ? '...' : lucroRealVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        {/* LOADING SKELETON */}
        {carregando ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 className="animate-spin text-cyan-400" size={38} />
            <p className="text-sm font-medium">Carregando dados com segurança...</p>
          </div>
        ) : (
          <>
            {/* ABA DE ESTOQUE */}
            {abaAtiva === 'estoque' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                
                {/* Form Add Produto */}
                <div className="border bg-slate-900 rounded-xl border-slate-800 h-fit overflow-hidden">
                  <button 
                    onClick={() => setMostrarFormEstoque(!mostrarFormEstoque)}
                    className="w-full flex items-center justify-between p-5 text-left md:pointer-events-none"
                  >
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-200">
                      <PlusCircle className="text-cyan-400" size={20} /> Cadastrar Produto
                    </h2>
                    <span className="md:hidden text-slate-400">
                      {mostrarFormEstoque ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </span>
                  </button>

                  <div className={`px-5 pb-5 transition-all duration-300 ${mostrarFormEstoque ? 'block' : 'hidden md:block'}`}>
                    <form onSubmit={handleAdicionarProduto} className="space-y-4">
                      <div>
                        <label className="block mb-1 text-xs text-slate-400 uppercase font-semibold">Nome do Produto</label>
                        <input type="text" value={nome} onChange={e => setNome(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 text-slate-100 placeholder-slate-600" placeholder="Ex: iPhone 13 Pro Max" />
                      </div>
                      <div>
                        <label className="block mb-1 text-xs text-slate-400 uppercase font-semibold">Categoria</label>
                        <input type="text" value={categoria} onChange={e => setCategoria(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 text-slate-100 placeholder-slate-600" placeholder="Ex: Smartphones" />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block mb-1 text-[10px] text-slate-400 uppercase font-semibold">Qtd</label>
                          <input type="number" min="0" value={quantidade} onChange={e => setQuantidade(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 text-slate-100" placeholder="10" />
                        </div>
                        <div>
                          <label className="block mb-1 text-[10px] text-slate-400 uppercase font-semibold">Compra (R$)</label>
                          <input type="number" step="0.01" min="0" value={compra} onChange={e => setCompra(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 text-slate-100" placeholder="5000" />
                        </div>
                        <div>
                          <label className="block mb-1 text-[10px] text-slate-400 uppercase font-semibold">Venda (R$)</label>
                          <input type="number" step="0.01" min="0" value={venda} onChange={e => setVenda(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 text-slate-100" placeholder="6500" />
                        </div>
                      </div>
                      <button type="submit" className="w-full py-3.5 mt-2 text-sm font-bold transition-all rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-lg shadow-cyan-500/10">
                        Adicionar ao Estoque
                      </button>
                    </form>
                  </div>
                </div>

                {/* Listagem do Estoque */}
                <div className="p-5 border bg-slate-900 rounded-xl border-slate-800 lg:col-span-2">
                  <div className="flex flex-col gap-4 mb-5 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-lg font-bold text-slate-200">Produtos no Estoque</h2>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 text-slate-500" size={16} />
                      <input 
                        type="text" 
                        value={buscaEstoque} 
                        onChange={e => setBuscaEstoque(e.target.value)}
                        placeholder="Buscar produto ou categoria..." 
                        className="w-full pl-9 pr-4 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-cyan-500 sm:w-64 text-slate-100"
                      />
                    </div>
                  </div>

                  {/* Tabela Desktop */}
                  <div className="hidden md:block overflow-x-auto border rounded-lg border-slate-800">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-xs border-b bg-slate-950 border-slate-800 text-slate-400">
                          <th className="p-3.5">Produto</th>
                          <th className="p-3.5">Categoria</th>
                          <th className="p-3.5">Qtd</th>
                          <th className="p-3.5">Compra</th>
                          <th className="p-3.5">Venda</th>
                          <th className="p-3.5 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm divide-y divide-slate-800">
                        {produtosFiltrados.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="py-8 text-center text-slate-500">Nenhum produto encontrado.</td>
                          </tr>
                        ) : (
                          produtosFiltrados.map(p => (
                            <tr key={p.id} className="hover:bg-slate-800/30">
                              <td className="p-3.5 font-semibold text-slate-200">{p.nome}</td>
                              <td className="p-3.5 text-slate-400">{p.categoria}</td>
                              <td className="p-3.5">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${Number(p.quantidade) < 3 ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-800 text-slate-300'}`}>
                                  {p.quantidade} un
                                </span>
                              </td>
                              <td className="p-3.5 font-mono text-slate-300">R$ {Number(p.compra).toFixed(2)}</td>
                              <td className="p-3.5 font-mono text-cyan-400 font-semibold">R$ {Number(p.venda).toFixed(2)}</td>
                              <td className="p-3.5 text-center">
                                <button onClick={() => handleDeletarProduto(p.id)} className="p-2 transition-colors rounded text-rose-500 hover:bg-rose-500/10">
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Cards Mobile */}
                  <div className="md:hidden space-y-3">
                    {produtosFiltrados.length === 0 ? (
                      <p className="text-center text-slate-500 py-6">Nenhum produto cadastrado.</p>
                    ) : (
                      produtosFiltrados.map(p => (
                        <div key={p.id} className="p-4 bg-slate-950 border border-slate-800/60 rounded-xl flex justify-between items-center">
                          <div>
                            <h3 className="font-bold text-slate-100 text-base">{p.nome}</h3>
                            <p className="text-xs text-slate-500 mb-2">{p.categoria}</p>
                            <div className="flex gap-3 text-xs">
                              <span className="text-slate-400">Compra: R$ {Number(p.compra).toFixed(0)}</span>
                              <span className="text-cyan-400 font-bold">Venda: R$ {Number(p.venda).toFixed(0)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-3">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${Number(p.quantidade) < 3 ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-800 text-slate-300'}`}>
                              {p.quantidade} un
                            </span>
                            <button onClick={() => handleDeletarProduto(p.id)} className="p-2 transition-colors rounded-lg bg-rose-500/10 text-rose-500">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                </div>
              </div>
            )}

            {/* ABA DE VENDAS */}
            {abaAtiva === 'vendas' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                
                {/* Form Add Venda */}
                <div className="border bg-slate-900 rounded-xl border-slate-800 h-fit overflow-hidden">
                  <button 
                    onClick={() => setMostrarFormVenda(!mostrarFormVenda)}
                    className="w-full flex items-center justify-between p-5 text-left md:pointer-events-none"
                  >
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-200">
                      <ShoppingCart className="text-emerald-400" size={20} /> Registrar Venda
                    </h2>
                    <span className="md:hidden text-slate-400">
                      {mostrarFormVenda ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </span>
                  </button>

                  <div className={`px-5 pb-5 transition-all duration-300 ${mostrarFormVenda ? 'block' : 'hidden md:block'}`}>
                    <form onSubmit={handleRegistrarVenda} className="space-y-4">
                      <div>
                        <label className="block mb-1 text-xs text-slate-400 uppercase font-semibold">Selecionar Produto</label>
                        <select 
                          value={vendaProdutoId} 
                          onChange={e => {
                            setVendaProdutoId(e.target.value);
                            const prod = produtos.find(p => p.id === parseInt(e.target.value));
                            if (prod) setVendaValor(prod.venda);
                          }} 
                          className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="">Selecione um item...</option>
                          {produtos.map(p => (
                            <option key={p.id} value={p.id} disabled={Number(p.quantidade) < 1}>
                              {p.nome} ({p.quantidade} un disponíveis)
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block mb-1 text-xs text-slate-400 uppercase font-semibold">Nome do Cliente</label>
                        <input type="text" value={vendaCliente} onChange={e => setVendaCliente(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-100 placeholder-slate-600" placeholder="Ex: Maria Oliveira" />
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <label className="block mb-1 text-[10px] text-slate-400 uppercase font-semibold">Preço Unitário (R$)</label>
                          <input type="number" step="0.01" min="0" value={vendaValor} onChange={e => setVendaValor(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-100" placeholder="0.00" />
                        </div>
                        <div>
                          <label className="block mb-1 text-[10px] text-slate-400 uppercase font-semibold">Qtd</label>
                          <input 
                            type="number" 
                            min="1" 
                            value={vendaQuantidade} 
                            onChange={e => setVendaQuantidade(e.target.value)} 
                            className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-100" 
                            placeholder="1" 
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block mb-1 text-xs text-slate-400 uppercase font-semibold">Data</label>
                        <input type="date" value={vendaData} onChange={e => setVendaData(e.target.value)} className="w-full p-3 text-sm bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-100" />
                      </div>

                      {/* UX: Resumo visual de cálculo da Venda */}
                      {vendaProdutoId && (
                        <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-lg text-xs text-emerald-400 flex flex-col gap-1 font-medium">
                          <div className="flex justify-between text-[10px] text-slate-500">
                            <span>Resumo:</span>
                            <span>{vendaQuantidade}x de R$ {Number(vendaValor || 0).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between border-t border-emerald-500/10 pt-1 mt-1 font-bold text-sm">
                            <span>Total da Venda:</span>
                            <span>R$ {(Number(vendaValor || 0) * Number(vendaQuantidade || 1)).toFixed(2)}</span>
                          </div>
                        </div>
                      )}

                      <button type="submit" className="w-full py-3.5 mt-2 text-sm font-bold transition-all rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/10">
                        Confirmar Venda
                      </button>
                    </form>
                  </div>
                </div>

                {/* Histórico de Vendas */}
                <div className="p-5 border bg-slate-900 rounded-xl border-slate-800 lg:col-span-2">
                  <div className="flex flex-col gap-4 mb-5 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-lg font-bold text-slate-200">Histórico de Vendas</h2>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 text-slate-500" size={16} />
                      <input 
                        type="text" 
                        value={buscaVendas} 
                        onChange={e => setBuscaVendas(e.target.value)}
                        placeholder="Buscar por cliente, produto ou data..." 
                        className="w-full pl-9 pr-4 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 sm:w-64 text-slate-100"
                      />
                    </div>
                  </div>

                  {/* Tabela Desktop */}
                  <div className="hidden md:block overflow-x-auto border rounded-lg border-slate-800">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-xs border-b bg-slate-950 border-slate-800 text-slate-400">
                          <th className="p-3.5">Data</th>
                          <th className="p-3.5">Cliente</th>
                          <th className="p-3.5">Produto Vendido</th>
                          <th className="p-3.5 text-center">Qtd</th>
                          <th className="p-3.5 text-right">Valor Venda</th>
                          <th className="p-3.5 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm divide-y divide-slate-800">
                        {vendasFiltradas.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="py-8 text-center text-slate-500">Nenhuma venda registrada.</td>
                          </tr>
                        ) : (
                          vendasFiltradas.map(v => (
                            <tr key={v.id} className="hover:bg-slate-800/30">
                              <td className="p-3.5 text-slate-400">{v.data.split('-').reverse().join('/')}</td>
                              <td className="p-3.5 font-medium text-slate-200">{v.cliente}</td>
                              <td className="p-3.5 text-slate-300">{v.nomeProduto || `Item #${v.produtoId}`}</td>
                              <td className="p-3.5 text-center font-semibold text-slate-400">{v.quantidade || 1} un</td>
                              <td className="p-3.5 text-right font-mono text-emerald-400 font-bold">
                                R$ {(Number(v.valorVenda) * Number(v.quantidade || 1)).toFixed(2)}
                              </td>
                              <td className="p-3.5 text-center">
                                <button onClick={() => handleDeletarVenda(v.id)} className="p-2 transition-colors rounded text-rose-500 hover:bg-rose-500/10">
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Cards Mobile */}
                  <div className="md:hidden space-y-3">
                    {vendasFiltradas.length === 0 ? (
                      <p className="text-center text-slate-500 py-6">Nenhuma venda registrada.</p>
                    ) : (
                      vendasFiltradas.map(v => (
                        <div key={v.id} className="p-4 bg-slate-950 border border-slate-800/60 rounded-xl flex justify-between items-center">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">{v.data.split('-').reverse().join('/')}</span>
                              <span className="text-xs text-slate-400 font-semibold">{v.cliente}</span>
                            </div>
                            <h4 className="font-bold text-slate-100 text-sm">
                              {v.nomeProduto || `Item #${v.produtoId}`} <span className="text-xs text-slate-500">({v.quantidade || 1}x)</span>
                            </h4>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-extrabold text-emerald-400 font-mono">
                              R$ {(Number(v.valorVenda) * Number(v.quantidade || 1)).toFixed(0)}
                            </span>
                            <button onClick={() => handleDeletarVenda(v.id)} className="p-2 transition-colors rounded-lg bg-rose-500/10 text-rose-500">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}