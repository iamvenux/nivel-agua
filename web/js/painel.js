const URL_API = 'api/leituras.php?limite=50';
const INTERVALO_ATUALIZACAO = 5000;
const TEMPO_SEM_DADOS = 30000;
const ALERTA_BAIXO = 20;
const ALERTA_ALTO = 90;

const NOMES_STATUS = {
  baixo: 'Nível baixo',
  normal: 'Normal',
  alto: 'Nível alto',
};

const el = (id) => document.getElementById(id);

function paraData(texto) {
  return new Date(texto.replace(' ', 'T'));
}

function formatarHora(texto) {
  return paraData(texto).toLocaleTimeString('pt-BR');
}

function formatarDataHora(texto) {
  const data = paraData(texto);
  return data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR');
}

function definirConexao(estado, texto) {
  el('conexao').className = 'conexao ' + estado;
  el('conexao-texto').textContent = texto;
}

function mostrarAtual(atual) {
  if (!atual) {
    el('porcentagem').textContent = '--%';
    el('agua').style.height = '0%';
    el('status').textContent = 'Sem dados';
    el('status').className = 'selo';
    el('distancia').textContent = '--';
    el('horario').textContent = '--';
    el('alerta').className = 'alerta oculto';
    return;
  }

  el('porcentagem').textContent = atual.nivel + '%';
  el('agua').style.height = atual.nivel + '%';
  el('status').textContent = NOMES_STATUS[atual.status];
  el('status').className = 'selo ' + atual.status;
  el('distancia').textContent = atual.distancia.toFixed(1) + ' cm';
  el('horario').textContent = formatarHora(atual.criado_em);

  if (atual.status === 'baixo') {
    el('alerta').className = 'alerta baixo';
    el('alerta-titulo').textContent = 'Atenção: nível baixo.';
    el('alerta-texto').textContent = 'A caixa está com ' + atual.nivel + '% de água.';
  } else if (atual.status === 'alto') {
    el('alerta').className = 'alerta alto';
    el('alerta-titulo').textContent = 'Atenção: nível alto.';
    el('alerta-texto').textContent = 'A caixa está com ' + atual.nivel + '% de água, perto de transbordar.';
  } else {
    el('alerta').className = 'alerta oculto';
  }
}

function mostrarTabela(historico) {
  const tabela = el('tabela');
  tabela.innerHTML = '';

  if (historico.length === 0) {
    const linha = tabela.insertRow();
    const celula = linha.insertCell();
    celula.colSpan = 4;
    celula.className = 'vazio';
    celula.textContent = 'Aguardando medições...';
    return;
  }

  historico.slice(-15).reverse().forEach((leitura) => {
    const linha = tabela.insertRow();
    linha.insertCell().textContent = formatarDataHora(leitura.criado_em);
    linha.insertCell().textContent = leitura.nivel + '%';
    linha.insertCell().textContent = leitura.distancia.toFixed(1) + ' cm';

    const selo = document.createElement('span');
    selo.className = 'selo ' + leitura.status;
    selo.textContent = NOMES_STATUS[leitura.status];
    linha.insertCell().appendChild(selo);
  });
}

function desenharGrafico(historico) {
  const svg = el('grafico');
  const largura = 600;
  const altura = 260;
  const margem = { topo: 12, direita: 16, baixo: 28, esquerda: 40 };
  const areaL = largura - margem.esquerda - margem.direita;
  const areaA = altura - margem.topo - margem.baixo;

  const y = (valor) => margem.topo + (1 - valor / 100) * areaA;

  let conteudo = '';

  [0, 25, 50, 75, 100].forEach((valor) => {
    conteudo += `<line x1="${margem.esquerda}" x2="${largura - margem.direita}" y1="${y(valor)}" y2="${y(valor)}" stroke="#e3ebf2" />`;
    conteudo += `<text x="${margem.esquerda - 8}" y="${y(valor) + 4}" text-anchor="end" font-size="11" fill="#5a6f85">${valor}%</text>`;
  });

  conteudo += `<line x1="${margem.esquerda}" x2="${largura - margem.direita}" y1="${y(ALERTA_ALTO)}" y2="${y(ALERTA_ALTO)}" stroke="#e2650f" stroke-dasharray="5 5" />`;
  conteudo += `<line x1="${margem.esquerda}" x2="${largura - margem.direita}" y1="${y(ALERTA_BAIXO)}" y2="${y(ALERTA_BAIXO)}" stroke="#d92d2d" stroke-dasharray="5 5" />`;

  if (historico.length < 2) {
    conteudo += `<text x="${largura / 2}" y="${altura / 2}" text-anchor="middle" font-size="14" fill="#5a6f85">Aguardando mais medições...</text>`;
    svg.innerHTML = conteudo;
    return;
  }

  const x = (i) => margem.esquerda + (i / (historico.length - 1)) * areaL;
  const pontos = historico.map((leitura, i) => `${x(i).toFixed(1)},${y(leitura.nivel).toFixed(1)}`);
  const ultimo = historico[historico.length - 1];

  conteudo += `
    <defs>
      <linearGradient id="preenchimento" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4cc3f5" stop-opacity="0.45" />
        <stop offset="100%" stop-color="#4cc3f5" stop-opacity="0.02" />
      </linearGradient>
    </defs>
    <polygon points="${margem.esquerda},${y(0)} ${pontos.join(' ')} ${x(historico.length - 1)},${y(0)}" fill="url(#preenchimento)" />
    <polyline points="${pontos.join(' ')}" fill="none" stroke="#0b6aa8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
    <circle cx="${x(historico.length - 1)}" cy="${y(ultimo.nivel)}" r="5" fill="#0b6aa8" stroke="#fff" stroke-width="2" />
    <text x="${margem.esquerda}" y="${altura - 6}" font-size="11" fill="#5a6f85">${formatarHora(historico[0].criado_em)}</text>
    <text x="${largura - margem.direita}" y="${altura - 6}" text-anchor="end" font-size="11" fill="#5a6f85">${formatarHora(ultimo.criado_em)}</text>
  `;

  svg.innerHTML = conteudo;
}

async function atualizar() {
  try {
    const resposta = await fetch(URL_API, { cache: 'no-store' });
    if (!resposta.ok) throw new Error('Erro ' + resposta.status);

    const dados = await resposta.json();

    mostrarAtual(dados.atual);
    mostrarTabela(dados.historico);
    desenharGrafico(dados.historico);

    if (!dados.atual) {
      definirConexao('atrasado', 'Aguardando a ESP32');
    } else if (Date.now() - paraData(dados.atual.criado_em).getTime() > TEMPO_SEM_DADOS) {
      definirConexao('atrasado', 'Sem medições recentes');
    } else {
      definirConexao('online', 'ESP32 online');
    }
  } catch (erro) {
    definirConexao('erro', 'Sem conexão com a API');
  }
}

atualizar();
setInterval(atualizar, INTERVALO_ATUALIZACAO);
