function obterTransacoesDoStorage() {
    const dados = localStorage.getItem('transacoes');
    if (dados) {
        return JSON.parse(dados);
    }
    return [];
}

function salvarTransacoesNoStorage(transacoes) {
    localStorage.setItem('transacoes', JSON.stringify(transacoes));
}

function formatarMoeda(valor) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
}

function formatarData(dataISO) {
    if (!dataISO) return '';
    const [ano, mes, dia] = dataISO.split('-');
    return `${dia}/${mes}/${ano}`;
}

function escapeHtml(texto) {
    if (!texto) return '';
    return texto.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

let transacoes = [];

function carregarTransacoes() {
    transacoes = obterTransacoesDoStorage();
    return transacoes;
}

function calcularTotais(transacoesArray) {
    let receitas = 0;
    let despesas = 0;
    
    transacoesArray.forEach(transacao => {
        if (transacao.tipo === 'entrada') {
            receitas += transacao.valor;
        } else {
            despesas += transacao.valor;
        }
    });
    
    const saldo = receitas - despesas;
    return { receitas, despesas, saldo };
}

function getTransacoesUltimos30Dias(transacoesArray) {
    const hoje = new Date();
    const trintaDiasAtras = new Date();
    trintaDiasAtras.setDate(hoje.getDate() - 30);
    
    return transacoesArray.filter(transacao => {
        const dataTransacao = new Date(transacao.data);
        return dataTransacao >= trintaDiasAtras && dataTransacao <= hoje;
    });
}

function calcularSaldoMensalReal(transacoesArray) {
    const transacoesFiltradas = getTransacoesUltimos30Dias(transacoesArray);
    const { receitas, despesas } = calcularTotais(transacoesFiltradas);
    return { receitasMensais: receitas, despesasMensais: despesas, saldoMensal: receitas - despesas };
}

function calcularProjecao3Meses(saldoMensal) {
    return saldoMensal * 3;
}

function calcularTaxaSaude(receitasMensais, saldoMensal) {
    if (receitasMensais === 0) return 0;
    return saldoMensal / receitasMensais;
}

function obterClassificacaoSaude(taxa) {
    if (taxa > 0.3) return { texto: 'Saudável', cor: '#22C55E', nivel: 'verde' };
    if (taxa > 0.1) return { texto: 'Atenção', cor: '#EAB308', nivel: 'amarelo' };
    if (taxa > 0) return { texto: 'Risco', cor: '#F97316', nivel: 'laranja' };
    return { texto: 'Crítico', cor: '#EF4444', nivel: 'vermelho' };
}

function gerarMensagemInteligente(saldoMensal, projecao) {
    if (saldoMensal < 0) {
        const perdaMensal = Math.abs(saldoMensal);
        return `⚠️ Você está perdendo ${formatarMoeda(perdaMensal)} por mês. Mantendo esse ritmo, em 3 meses você terá ${formatarMoeda(projecao)}.`;
    } else if (saldoMensal > 0) {
        return `✅ Você está economizando ${formatarMoeda(saldoMensal)} por mês. Em 3 meses isso pode se tornar ${formatarMoeda(projecao)}. Continue assim!`;
    } else {
        return `📊 Seu saldo mensal está neutro. Busque aumentar receitas ou reduzir despesas para construir um futuro melhor.`;
    }
}

function atualizarDashboard() {
    const totalReceitasEl = document.getElementById('totalReceitas');
    const totalDespesasEl = document.getElementById('totalDespesas');
    const saldoAtualEl = document.getElementById('saldoAtual');
    
    if (!totalReceitasEl) return;
    
    const transacoesAtual = carregarTransacoes();
    const { receitas, despesas, saldo } = calcularTotais(transacoesAtual);
    
    totalReceitasEl.innerHTML = formatarMoeda(receitas);
    totalDespesasEl.innerHTML = formatarMoeda(despesas);
    saldoAtualEl.innerHTML = formatarMoeda(saldo);
    
    if (saldo >= 0) {
        saldoAtualEl.style.color = '#22C55E';
    } else {
        saldoAtualEl.style.color = '#EF4444';
    }
    
    const { receitasMensais, despesasMensais, saldoMensal } = calcularSaldoMensalReal(transacoesAtual);
    
    const receitasMensaisEl = document.getElementById('receitasMensais');
    const despesasMensaisEl = document.getElementById('despesasMensais');
    const saldoMensalRealEl = document.getElementById('saldoMensalReal');
    const projecao3MesesEl = document.getElementById('projecao3Meses');
    const mensagemInteligenteEl = document.getElementById('mensagemInteligente');
    
    if (receitasMensaisEl) {
        receitasMensaisEl.innerHTML = formatarMoeda(receitasMensais);
        despesasMensaisEl.innerHTML = formatarMoeda(despesasMensais);
        saldoMensalRealEl.innerHTML = formatarMoeda(saldoMensal);
        
        const projecao = calcularProjecao3Meses(saldoMensal);
        projecao3MesesEl.innerHTML = formatarMoeda(projecao);
        
        const mensagem = gerarMensagemInteligente(saldoMensal, projecao);
        mensagemInteligenteEl.innerHTML = mensagem;
        
        const taxa = calcularTaxaSaude(receitasMensais, saldoMensal);
        const classificacao = obterClassificacaoSaude(taxa);
        const progressFill = document.getElementById('progressFill');
        const saudeStatusEl = document.getElementById('saudeStatus');
        
        let larguraPercentual = taxa * 100;
        if (larguraPercentual > 100) larguraPercentual = 100;
        if (larguraPercentual < 0) larguraPercentual = 0;
        
        if (progressFill) {
            progressFill.style.width = `${larguraPercentual}%`;
            progressFill.style.backgroundColor = classificacao.cor;
        }
        if (saudeStatusEl) {
            saudeStatusEl.innerHTML = `<span style="color: ${classificacao.cor}">●</span> ${classificacao.texto} (${(taxa * 100).toFixed(1)}% de eficiência)`;
        }
    }
}

function renderizarUltimasTransacoes() {
    const container = document.getElementById('listaResumoTransacoes');
    if (!container) return;
    
    const transacoesAtual = carregarTransacoes();
    
    if (transacoesAtual.length === 0) {
        container.innerHTML = '<div class="empty-state">Nenhuma transação registrada</div>';
        return;
    }
    
    const ordenadas = [...transacoesAtual].sort((a, b) => new Date(b.data) - new Date(a.data));
    const ultimas = ordenadas.slice(0, 5);
    
    container.innerHTML = ultimas.map(transacao => {
        const valorFormatado = formatarMoeda(transacao.valor);
        const dataFormatada = formatarData(transacao.data);
        const classeValor = transacao.tipo === 'entrada' ? 'valor-verde' : 'valor-vermelho';
        const sinal = transacao.tipo === 'entrada' ? '+' : '-';
        
        return `
            <div class="transacao-resumo-item">
                <div class="resumo-info">
                    <span class="resumo-nome">${escapeHtml(transacao.descricao)}</span>
                    <span class="resumo-data">${dataFormatada}</span>
                </div>
                <div class="resumo-valor ${classeValor}">${sinal} ${valorFormatado}</div>
            </div>
        `;
    }).join('');
}

function removerTransacao(id) {
    if (confirm('Tem certeza que deseja excluir esta transação?')) {
        let transacoesAtual = obterTransacoesDoStorage();
        const novasTransacoes = transacoesAtual.filter(t => t.id !== id);
        salvarTransacoesNoStorage(novasTransacoes);
        
        transacoes = novasTransacoes;
        
        atualizarDashboard();
        renderizarUltimasTransacoes();
        
        if (typeof renderizarListaTransacoes === 'function') {
            renderizarListaTransacoes();
        }
        
        if (typeof atualizarRelatorios === 'function') {
            atualizarRelatorios();
        }
        
        console.log('Transação removida com sucesso!');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    carregarTransacoes();
    
    atualizarDashboard();
    renderizarUltimasTransacoes();
    
    window.addEventListener('storage', (evento) => {
        if (evento.key === 'transacoes') {
            carregarTransacoes();
            atualizarDashboard();
            renderizarUltimasTransacoes();
            if (typeof renderizarListaTransacoes === 'function') {
                renderizarListaTransacoes();
            }
            if (typeof atualizarRelatorios === 'function') {
                atualizarRelatorios();
            }
        }
    });
});

window.obterTransacoesDoStorage = obterTransacoesDoStorage;
window.salvarTransacoesNoStorage = salvarTransacoesNoStorage;
window.formatarMoeda = formatarMoeda;
window.formatarData = formatarData;
window.escapeHtml = escapeHtml;
window.carregarTransacoes = carregarTransacoes;
window.atualizarDashboard = atualizarDashboard;
window.renderizarUltimasTransacoes = renderizarUltimasTransacoes;
window.removerTransacao = removerTransacao;
window.calcularTotais = calcularTotais;
window.calcularSaldoMensalReal = calcularSaldoMensalReal;