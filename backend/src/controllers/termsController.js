import { z } from 'zod'
import { query } from '../database/pool.js'
import { auditLog } from '../services/auditService.js'
import { createZapSignDocument } from '../services/zapsignService.js'

const termoSchema = z.object({
  colaborador: z.object({
    nome: z.string().min(1),
    cpf: z.string().min(11),
    email: z.string().email(),
    telefone: z.string().optional().nullable(),
    cargo: z.string().optional().nullable(),
    setor: z.string().optional().nullable()
  }),
  item_ids: z.array(z.string().uuid()).min(1),
  local_data: z.string().optional().nullable()
})

function numeros(valor) {
  return String(valor || '').replace(/\D/g, '')
}

function whatsappUrl(nome, telefone, signUrl) {
  const tel = numeros(telefone)

  if (!tel || !signUrl) return null

  const telefoneComPais = tel.startsWith('55') ? tel : `55${tel}`

  const msg = `Olá, ${nome}.

Segue o Termo de Responsabilidade dos equipamentos do Grupo 3RN para assinatura:

${signUrl}

Após assinar, o sistema atualizará o status automaticamente.`

  return `https://wa.me/${telefoneComPais}?text=${encodeURIComponent(msg)}`
}

export async function listTerms(req, res) {
  try {
    const result = await query(
      `select t.*, c.nome as colaborador_nome, c.cpf as colaborador_cpf, c.email as colaborador_email
       from termos_responsabilidade t
       left join colaboradores c on c.id = t.colaborador_id
       order by t.created_at desc`
    )

    return res.json({ termos: result.rows })
  } catch (error) {
    console.error('Erro ao listar termos:', error)

    return res.status(500).json({
      error: 'Erro ao listar termos.',
      details: error.message
    })
  }
}

export async function createTerm(req, res) {
  try {
    console.log('Body recebido em /api/termos/zapsign:', {
      tem_colaborador: Boolean(req.body?.colaborador),
      item_ids: req.body?.item_ids,
      local_data: req.body?.local_data
    })

    const parsed = termoSchema.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Dados inválidos.',
        issues: parsed.error.issues
      })
    }

    const { colaborador, item_ids, local_data } = parsed.data

    const cpfLimpo = numeros(colaborador.cpf)
    const telefoneLimpo = numeros(colaborador.telefone)

    const itensResult = await query(
      'select * from itens where id = any($1::uuid[])',
      [item_ids]
    )

    const itens = itensResult.rows

    if (!itens.length) {
      return res.status(400).json({
        error: 'Nenhum ativo encontrado.'
      })
    }

    let colabResult = await query(
      'select * from colaboradores where cpf = $1',
      [cpfLimpo]
    )

    let colab = colabResult.rows[0]

    if (colab) {
      const update = await query(
        `update colaboradores
         set nome=$1, email=$2, telefone=$3, cargo=$4, setor=$5, updated_at=now()
         where id=$6
         returning *`,
        [
          colaborador.nome,
          colaborador.email,
          telefoneLimpo || null,
          colaborador.cargo || null,
          colaborador.setor || null,
          colab.id
        ]
      )

      colab = update.rows[0]
    } else {
      const insert = await query(
        `insert into colaboradores (nome, cpf, email, telefone, cargo, setor)
         values ($1,$2,$3,$4,$5,$6)
         returning *`,
        [
          colaborador.nome,
          cpfLimpo,
          colaborador.email,
          telefoneLimpo || null,
          colaborador.cargo || null,
          colaborador.setor || null
        ]
      )

      colab = insert.rows[0]
    }

    const localData = local_data || `Itaberaí/GO, ${new Date().toLocaleDateString('pt-BR')}`

    console.log('Chamando ZapSign com:', {
      colaborador: {
        nome: colab.nome,
        email: colab.email,
        cpf: cpfLimpo ? '***CPF***' : '',
        telefone: telefoneLimpo ? '***TELEFONE***' : ''
      },
      itens: itens.length,
      localData
    })

    const zapsign = await createZapSignDocument({
      colaborador: {
        ...colab,
        cpf: cpfLimpo,
        telefone: telefoneLimpo
      },
      itens,
      localData
    })

    const signer = Array.isArray(zapsign.signers) ? zapsign.signers[0] : null

    const signUrl =
      signer?.sign_url ||
      signer?.sign_url_short ||
      signer?.url ||
      zapsign.sign_url ||
      null

    const wa = whatsappUrl(colab.nome, telefoneLimpo, signUrl)

    const termoResult = await query(
      `insert into termos_responsabilidade (
        colaborador_id,
        status,
        zapsign_document_token,
        zapsign_signer_token,
        zapsign_sign_url,
        pdf_original_url,
        whatsapp_url,
        local_data,
        criado_por,
        signer_auth_mode
      ) values ($1,'enviado',$2,$3,$4,$5,$6,$7,$8,'assinaturaTela')
      returning *`,
      [
        colab.id,
        zapsign.token || null,
        signer?.token || null,
        signUrl,
        zapsign.original_file || null,
        wa,
        localData,
        req.user.id
      ]
    )

    const termo = termoResult.rows[0]

    for (const item of itens) {
      await query(
        `insert into termo_itens (termo_id, item_id, modelo, patrimonio, numero_serie, setor, time)
         values ($1,$2,$3,$4,$5,$6,$7)`,
        [
          termo.id,
          item.id,
          item.modelo,
          item.patrimonio,
          item.numero_serie,
          item.setor,
          item.time
        ]
      )
    }

    await auditLog({
      usuarioId: req.user.id,
      acao: 'GERAR_TERMO_ZAPSIGN',
      tabela: 'termos_responsabilidade',
      registroId: termo.id,
      detalhes: {
        colaborador: colab.nome,
        itens: itens.length
      }
    })

    return res.status(201).json({
      termo,
      sign_url: signUrl,
      whatsapp_url: wa,
      zapsign
    })
  } catch (error) {
    console.error('Erro ao gerar termo ZapSign:', error)

    return res.status(error.status || 500).json({
      error: error.message || 'Erro ao gerar termo na ZapSign.',
      details: error.details || null
    })
  }
}
