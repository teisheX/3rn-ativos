import { z } from 'zod'
import { query } from '../database/pool.js'
import { auditLog } from '../services/auditService.js'

function emptyToNull(value) {
  if (value === undefined) return undefined
  if (value === null) return null
  if (typeof value === 'string' && value.trim() === '') return null
  return value
}

const optionalText = z.preprocess(
  emptyToNull,
  z.string().optional().nullable()
)

const optionalUuid = z.preprocess(
  emptyToNull,
  z.string().uuid().optional().nullable()
)

const optionalDate = z.preprocess(
  emptyToNull,
  z.string().optional().nullable()
)

const optionalNumber = z.preprocess(
  emptyToNull,
  z.coerce.number().optional().nullable()
)

const itemBaseSchema = z.object({
  nome: z.string().trim().optional().nullable(),
  modelo: z.string().trim().optional().nullable(),

  patrimonio: z.string().trim().min(1, 'Patrimônio é obrigatório.'),

  numero_serie: optionalText,
  codigo_barras: optionalText,

  categoria_id: optionalUuid,
  marca_id: optionalUuid,
  localizacao_id: z.preprocess(emptyToNull, z.string().uuid({ message: 'Localização é obrigatória.' })),

  status: z
    .enum(['disponivel', 'em_uso', 'manutencao', 'descartado'])
    .optional()
    .default('disponivel'),

  quantidade: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .default(1),

  setor: optionalText,
  time: optionalText,
  tipo_item: optionalText,
  responsavel_atual: optionalText,
  fornecedor: optionalText,

  valor_estimado: optionalNumber,
  data_aquisicao: optionalDate,
  garantia_ate: optionalDate,
  observacoes: optionalText
});

const itemSchema = itemBaseSchema.refine((data) => {
  return Boolean((data.modelo || data.nome || '').trim())
}, {
  message: 'Nome é obrigatório.',
  path: ['nome']
})

const updateItemSchema = itemBaseSchema.partial().refine((data) => {
  if (data.modelo === undefined && data.nome === undefined) return true
  return Boolean((data.modelo || data.nome || '').trim())
}, {
  message: 'Nome não pode ficar vazio.',
  path: ['nome']
})

function normalizarItem(data) {
  return {
    ...data,
    modelo: String(data.modelo || data.nome || '').trim(),
    patrimonio: String(data.patrimonio || '').trim(),
    numero_serie: data.numero_serie || null,
    codigo_barras: data.codigo_barras || null,
    categoria_id: data.categoria_id || null,
    marca_id: data.marca_id || null,
    localizacao_id: data.localizacao_id,
    status: data.status || 'disponivel',
    quantidade: data.quantidade || 1,
    setor: data.setor || null,
    time: data.time || null,
    tipo_item: data.tipo_item || null,
    responsavel_atual: data.responsavel_atual || null,
    fornecedor: data.fornecedor || null,
    valor_estimado: data.valor_estimado ?? null,
    data_aquisicao: data.data_aquisicao || null,
    garantia_ate: data.garantia_ate || null,
    observacoes: data.observacoes || null
  }
}

function canSeeItem(user, item) {
  if (user.role !== 'leitor') return true
  if (!user.localizacao_id) return false
  return item.localizacao_id === user.localizacao_id
}

export async function listAssets(req, res) {
  try {
    const search = String(req.query.search || '').trim()
    const params = []
    let where = 'where 1=1'

    if (req.user.role === 'leitor') {
      params.push(req.user.localizacao_id)
      where += ` and i.localizacao_id = $${params.length}`
    }

    if (search) {
      params.push(`%${search}%`)
      where += ` and (
        i.modelo ilike $${params.length}
        or i.patrimonio ilike $${params.length}
        or i.numero_serie ilike $${params.length}
      )`
    }

    const result = await query(
      `select i.*, c.nome as categoria_nome, m.nome as marca_nome, l.nome as localizacao_nome
       from itens i
       left join categorias c on c.id = i.categoria_id
       left join marcas m on m.id = i.marca_id
       left join localizacoes l on l.id = i.localizacao_id
       ${where}
       order by i.created_at desc`,
      params
    )

    return res.json({ itens: result.rows })
  } catch (error) {
    console.error('Erro ao listar ativos:', error)

    return res.status(500).json({
      error: 'Erro ao listar ativos.',
      details: error.message
    })
  }
}

export async function getAsset(req, res) {
  try {
    const result = await query('select * from itens where id = $1', [req.params.id])
    const item = result.rows[0]

    if (!item) {
      return res.status(404).json({ error: 'Ativo não encontrado.' })
    }

    if (!canSeeItem(req.user, item)) {
      return res.status(403).json({ error: 'Acesso negado ao ativo.' })
    }

    return res.json({ item })
  } catch (error) {
    console.error('Erro ao buscar ativo:', error)

    return res.status(500).json({
      error: 'Erro ao buscar ativo.',
      details: error.message
    })
  }
}

export async function createAsset(req, res) {
  try {
    const parsed = itemSchema.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Dados inválidos.',
        issues: parsed.error.issues
      })
    }

    const item = normalizarItem(parsed.data)

    const result = await query(
      `insert into itens (
        modelo,
        patrimonio,
        numero_serie,
        codigo_barras,
        categoria_id,
        marca_id,
        localizacao_id,
        status,
        quantidade,
        setor,
        time,
        tipo_item,
        responsavel_atual,
        fornecedor,
        valor_estimado,
        data_aquisicao,
        garantia_ate,
        observacoes
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18
      ) returning *`,
      [
        item.modelo,
        item.patrimonio,
        item.numero_serie,
        item.codigo_barras,
        item.categoria_id,
        item.marca_id,
        item.localizacao_id,
        item.status,
        item.quantidade,
        item.setor,
        item.time,
        item.tipo_item,
        item.responsavel_atual,
        item.fornecedor,
        item.valor_estimado,
        item.data_aquisicao,
        item.garantia_ate,
        item.observacoes
      ]
    )

    await auditLog({
      usuarioId: req.user.id,
      acao: 'CRIAR_ATIVO',
      tabela: 'itens',
      registroId: result.rows[0].id,
      detalhes: result.rows[0]
    })

    return res.status(201).json({ item: result.rows[0] })
  } catch (error) {
    console.error('Erro ao criar ativo:', error)

    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Já existe um ativo com esse patrimônio.'
      })
    }

    return res.status(500).json({
      error: 'Erro ao criar ativo.',
      details: error.message
    })
  }
}

export async function updateAsset(req, res) {
  try {
    const parsed = updateItemSchema.safeParse(req.body)

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Dados inválidos.',
        issues: parsed.error.issues
      })
    }

    const oldResult = await query('select * from itens where id = $1', [req.params.id])
    const oldItem = oldResult.rows[0]

    if (!oldItem) {
      return res.status(404).json({ error: 'Ativo não encontrado.' })
    }

    if (!canSeeItem(req.user, oldItem)) {
      return res.status(403).json({ error: 'Acesso negado ao ativo.' })
    }

    const merged = {
      ...oldItem,
      ...parsed.data
    }

    if (parsed.data.nome && !parsed.data.modelo) {
      merged.modelo = parsed.data.nome
    }

    const current = normalizarItem(merged)

    const result = await query(
      `update itens set
        modelo=$1,
        patrimonio=$2,
        numero_serie=$3,
        codigo_barras=$4,
        categoria_id=$5,
        marca_id=$6,
        localizacao_id=$7,
        status=$8,
        quantidade=$9,
        setor=$10,
        time=$11,
        tipo_item=$12,
        responsavel_atual=$13,
        fornecedor=$14,
        valor_estimado=$15,
        data_aquisicao=$16,
        garantia_ate=$17,
        observacoes=$18,
        updated_at=now()
       where id=$19
       returning *`,
      [
        current.modelo,
        current.patrimonio,
        current.numero_serie,
        current.codigo_barras,
        current.categoria_id,
        current.marca_id,
        current.localizacao_id,
        current.status,
        current.quantidade,
        current.setor,
        current.time,
        current.tipo_item,
        current.responsavel_atual,
        current.fornecedor,
        current.valor_estimado,
        current.data_aquisicao,
        current.garantia_ate,
        current.observacoes,
        req.params.id
      ]
    )

    await auditLog({
      usuarioId: req.user.id,
      acao: 'EDITAR_ATIVO',
      tabela: 'itens',
      registroId: req.params.id,
      detalhes: {
        antes: oldItem,
        depois: result.rows[0]
      }
    })

    return res.json({ item: result.rows[0] })
  } catch (error) {
    console.error('Erro ao editar ativo:', error)

    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Já existe um ativo com esse patrimônio.'
      })
    }

    return res.status(500).json({
      error: 'Erro ao editar ativo.',
      details: error.message
    })
  }
}

export async function deleteAsset(req, res) {
  try {
    const oldResult = await query('select * from itens where id = $1', [req.params.id])
    const item = oldResult.rows[0]

    if (!item) {
      return res.status(404).json({ error: 'Ativo não encontrado.' })
    }

    if (!canSeeItem(req.user, item)) {
      return res.status(403).json({ error: 'Acesso negado ao ativo.' })
    }

    const result = await query('delete from itens where id = $1 returning *', [req.params.id])

    await auditLog({
      usuarioId: req.user.id,
      acao: 'EXCLUIR_ATIVO',
      tabela: 'itens',
      registroId: req.params.id,
      detalhes: result.rows[0]
    })

    return res.json({ success: true })
  } catch (error) {
    console.error('Erro ao excluir ativo:', error)

    return res.status(500).json({
      error: 'Erro ao excluir ativo.',
      details: error.message
    })
  }
}
