import { randomUUID } from 'node:crypto'
import { env } from '../config/env.js'

function limparTexto(valor) {
  return String(valor ?? '').trim()
}

function somenteNumeros(valor) {
  return String(valor ?? '').replace(/\D/g, '')
}

function primeiroValor(obj, chaves) {
  for (const chave of chaves) {
    if (obj && obj[chave] !== undefined && obj[chave] !== null && obj[chave] !== '') {
      return obj[chave]
    }
  }

  return null
}

function normalizarColaborador(dados = {}) {
  const origem = dados?.colaborador || dados?.responsavel || dados?.funcionario || dados || {}

  const nome = limparTexto(
    primeiroValor(origem, [
      'nome',
      'name',
      'nome_colaborador',
      'colaborador_nome',
      'responsavel_nome',
      'nome_responsavel',
      'responsavel_atual'
    ]) ||
      primeiroValor(dados, [
        'nome',
        'name',
        'nome_colaborador',
        'colaborador_nome',
        'responsavel_nome',
        'nome_responsavel',
        'responsavel_atual'
      ])
  )

  const email = limparTexto(
    primeiroValor(origem, [
      'email',
      'email_colaborador',
      'colaborador_email',
      'responsavel_email',
      'email_responsavel'
    ]) ||
      primeiroValor(dados, [
        'email',
        'email_colaborador',
        'colaborador_email',
        'responsavel_email',
        'email_responsavel'
      ])
  ).toLowerCase()

  const cpf = somenteNumeros(
    primeiroValor(origem, [
      'cpf',
      'cpf_colaborador',
      'colaborador_cpf',
      'responsavel_cpf',
      'cpf_responsavel',
      'documento'
    ]) ||
      primeiroValor(dados, [
        'cpf',
        'cpf_colaborador',
        'colaborador_cpf',
        'responsavel_cpf',
        'cpf_responsavel',
        'documento'
      ])
  )

  const telefone = somenteNumeros(
    primeiroValor(origem, [
      'telefone',
      'celular',
      'whatsapp',
      'telefone_colaborador',
      'colaborador_telefone',
      'responsavel_telefone',
      'telefone_responsavel'
    ]) ||
      primeiroValor(dados, [
        'telefone',
        'celular',
        'whatsapp',
        'telefone_colaborador',
        'colaborador_telefone',
        'responsavel_telefone',
        'telefone_responsavel'
      ])
  )

  const cargo = limparTexto(
    primeiroValor(origem, ['cargo', 'funcao', 'função']) ||
      primeiroValor(dados, ['cargo', 'funcao', 'função'])
  )

  const setor = limparTexto(
    primeiroValor(origem, ['setor', 'departamento', 'time']) ||
      primeiroValor(dados, ['setor', 'departamento', 'time'])
  )

  return {
    ...origem,
    nome,
    email,
    cpf,
    telefone,
    cargo,
    setor
  }
}

function normalizarItens(itensRecebidos = []) {
  if (!Array.isArray(itensRecebidos)) return []

  return itensRecebidos.map(item => ({
    ...item,
    modelo: limparTexto(item.modelo || item.nome || item.descricao || item.descrição || 'Equipamento'),
    patrimonio: limparTexto(item.patrimonio || item.codigo_patrimonio || item.codigo || 'Sem patrimônio'),
    numero_serie: limparTexto(item.numero_serie || item.serie || item.serial || ''),
    setor: limparTexto(item.setor || ''),
    time: limparTexto(item.time || '')
  }))
}

function gerarMarkdownTermo({ colaborador, itens, localData }) {
  const listaEquipamentos = itens
    .map(item => {
      const extras = [
        item.numero_serie ? `Nº Série: ${item.numero_serie}` : null,
        item.setor ? `Setor: ${item.setor}` : null,
        item.time ? `Time: ${item.time}` : null
      ]
        .filter(Boolean)
        .join(' | ')

      return `- ${item.modelo} | Patrimônio: ${item.patrimonio}${extras ? ` | ${extras}` : ''}`
    })
    .join('\n')

  return `# TERMO DE RESPONSABILIDADE E ENTREGA DE EQUIPAMENTOS DE INFORMÁTICA

**EMPRESA:** GRUPO 3RN  
**ENDEREÇO:** Rua 21, Qd. 35, Lt. 03 – Jardim Cabral – Itaberaí/GO  

De um lado, a **EMPRESA**, e de outro lado:

**COLABORADOR:** ${colaborador.nome}  
**CPF:** ${colaborador.cpf}  
**CARGO:** ${colaborador.cargo || '-'}  
**SETOR:** ${colaborador.setor || '-'}  

Doravante denominado(a) **RESPONSÁVEL**.

## 1. DO OBJETO

1.1. O presente Termo tem por objeto o recebimento, pelo RESPONSÁVEL, dos equipamentos abaixo descritos, de propriedade exclusiva da EMPRESA, destinados única e exclusivamente à execução de suas atividades profissionais:

${listaEquipamentos}

## 2. DA RESPONSABILIDADE

2.1. O RESPONSÁVEL declara que recebeu os equipamentos acima descritos em perfeitas condições de uso, comprometendo-se a zelar pela sua correta utilização, conservação e guarda.

2.2. O RESPONSÁVEL compromete-se a:

a) Utilizar os equipamentos exclusivamente para fins relacionados às atividades da EMPRESA;  
b) Não emprestar, ceder, doar, vender ou permitir o uso por terceiros não autorizados;  
c) Seguir rigorosamente as orientações de uso, segurança e manutenção fornecidas pela EMPRESA.

## 3. DE DANOS, PERDA, FURTO OU ROUBO

3.1. Em caso de danos decorrentes de mau uso, negligência, imprudência ou uso indevido, o RESPONSÁVEL poderá ser responsabilizado pelos custos de reparo ou substituição dos equipamentos, conforme avaliação da EMPRESA.

3.2. Em situações de perda, furto ou roubo, o RESPONSÁVEL deverá comunicar imediatamente a EMPRESA, apresentando, quando aplicável, o respectivo boletim de ocorrência.

## 4. DA DEVOLUÇÃO

4.1. O RESPONSÁVEL compromete-se a devolver os equipamentos à EMPRESA:

a) Sempre que solicitado;  
b) Em caso de mudança de local de trabalho;  
c) Em caso de mudança de função ou setor;  
d) No desligamento da EMPRESA, independentemente do motivo.

4.2. Os equipamentos deverão ser devolvidos em boas condições de uso, ressalvado o desgaste natural decorrente do uso regular.

## 5. DISPOSIÇÕES GERAIS

5.1. O presente Termo não transfere ao RESPONSÁVEL a propriedade dos equipamentos, que permanece integralmente pertencente à EMPRESA.

5.2. O RESPONSÁVEL declara estar ciente e de pleno acordo com todas as condições aqui estabelecidas.

5.3. Este Termo entra em vigor na data de sua assinatura pelas partes.

**Local e Data:** ${localData || new Date().toLocaleDateString('pt-BR')}

---

**RESPONSÁVEL PELO EQUIPAMENTO**  
**Nome:** ${colaborador.nome}  
**CPF:** ${colaborador.cpf}
`
}

export function gerarLinkWhatsapp({ nome, telefone, signUrl }) {
  let telefoneLimpo = somenteNumeros(telefone)

  if (!telefoneLimpo || !signUrl) return null
  if (!telefoneLimpo.startsWith('55')) telefoneLimpo = `55${telefoneLimpo}`

  const mensagem = `Olá, ${limparTexto(nome)}.

Segue o Termo de Responsabilidade dos equipamentos do Grupo 3RN para assinatura:

${signUrl}

Após assinar, o sistema atualizará o status automaticamente.`

  return `https://wa.me/${telefoneLimpo}?text=${encodeURIComponent(mensagem)}`
}

async function chamarZapSignComTimeout(payload) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30000)

  try {
    const response = await fetch('https://api.zapsign.com.br/api/v1/docs/', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.zapsignApiToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    })

    return response
  } catch (error) {
    const apiError = new Error(
      error.name === 'AbortError'
        ? 'Tempo limite excedido ao chamar a ZapSign.'
        : 'Falha ao conectar com a ZapSign.'
    )

    apiError.status = error.name === 'AbortError' ? 504 : 502
    apiError.details = {
      original_error: error.message
    }

    throw apiError
  } finally {
    clearTimeout(timeout)
  }
}

export async function createZapSignDocument({ colaborador, itens, localData, ...resto }) {
  const colaboradorNormalizado = normalizarColaborador({
    ...resto,
    colaborador
  })

  const itensNormalizados = normalizarItens(itens)

  console.log('Dados recebidos para ZapSign:', {
    colaborador: {
      nome: colaboradorNormalizado.nome,
      email: colaboradorNormalizado.email,
      cpf: colaboradorNormalizado.cpf ? '***CPF_RECEBIDO***' : '',
      telefone: colaboradorNormalizado.telefone ? '***TELEFONE_RECEBIDO***' : ''
    },
    quantidade_itens: itensNormalizados.length
  })

  if (!colaboradorNormalizado.nome) {
    const error = new Error('Nome do colaborador é obrigatório.')
    error.status = 400
    error.details = {
      dica: 'Envie colaborador.nome, nome_colaborador, colaborador_nome ou responsavel_nome.'
    }
    throw error
  }

  if (!colaboradorNormalizado.email) {
    const error = new Error('E-mail do colaborador é obrigatório.')
    error.status = 400
    error.details = {
      dica: 'Envie colaborador.email, email_colaborador ou colaborador_email.'
    }
    throw error
  }

  if (!colaboradorNormalizado.cpf || colaboradorNormalizado.cpf.length !== 11) {
    const error = new Error('CPF do colaborador é obrigatório e deve ter 11 dígitos.')
    error.status = 400
    error.details = {
      dica: 'Envie colaborador.cpf, cpf_colaborador ou colaborador_cpf.'
    }
    throw error
  }

  if (!Array.isArray(itensNormalizados) || itensNormalizados.length === 0) {
    const error = new Error('Selecione pelo menos um ativo para gerar o termo.')
    error.status = 400
    throw error
  }

  if (env.zapsignMock) {
    const token = randomUUID()
    const signerToken = randomUUID()
    const signUrl = `${env.frontendUrl}/assinatura-teste/${signerToken}`

    return {
      token,
      original_file: null,
      signed_file: null,
      sign_url: signUrl,
      signers: [
        {
          token: signerToken,
          sign_url: signUrl,
          name: colaboradorNormalizado.nome,
          email: colaboradorNormalizado.email
        }
      ]
    }
  }

  if (!env.zapsignApiToken) {
    const error = new Error('ZAPSIGN_API_TOKEN não configurado no .env.')
    error.status = 500
    throw error
  }

  const markdownTermo = gerarMarkdownTermo({
    colaborador: colaboradorNormalizado,
    itens: itensNormalizados,
    localData
  })

  const payload = {
    name: `Termo de Responsabilidade - ${colaboradorNormalizado.nome}`,
    markdown_text: markdownTermo,
    lang: 'pt-br',
    disable_signer_emails: false,
    signers: [
      {
        name: colaboradorNormalizado.nome,
        email: colaboradorNormalizado.email,
        cpf: colaboradorNormalizado.cpf,
        auth_mode: 'assinaturaTela',
        require_cpf: true,
        require_selfie_photo: true,
        selfie_validation_type: 'none',
        send_automatic_email: true,
        send_automatic_whatsapp: true,
        send_automatic_whatsapp_signed_file: true,
        lock_name: true,
        lock_email: true,
        lock_phone: false,
        lock_cpf: true,
        phone_country: '55',
        phone_number: colaboradorNormalizado.telefone || ''
      }
    ]
  }

  const response = await chamarZapSignComTimeout(payload)

  const text = await response.text()

  let json = null

  try {
    json = JSON.parse(text)
  } catch (_error) {
    json = { raw_response: text }
  }

  if (!response.ok) {
    console.error('Erro ZapSign:', {
      status: response.status,
      response: json,
      payload_enviado: {
        name: payload.name,
        markdown_text_length: markdownTermo.length,
        signer: {
          name: colaboradorNormalizado.nome,
          email: colaboradorNormalizado.email,
          cpf: colaboradorNormalizado.cpf ? '***CPF_ENVIADO***' : '',
          phone_country: '55',
          phone_number: colaboradorNormalizado.telefone ? '***TELEFONE_ENVIADO***' : ''
        }
      }
    })

    const error = new Error(
      json?.message ||
        json?.detail ||
        json?.error ||
        json?.raw_response ||
        'Erro ao criar documento na ZapSign.'
    )

    error.status = response.status || 400
    error.details = json

    throw error
  }

  const signer = Array.isArray(json?.signers) ? json.signers[0] : null

  const signUrl =
    primeiroValor(signer, ['sign_url', 'sign_url_short', 'url', 'redirect_url']) ||
    primeiroValor(json, ['sign_url', 'sign_url_short', 'url', 'redirect_url'])

  return {
    ...json,
    sign_url: signUrl || null
  }
}
