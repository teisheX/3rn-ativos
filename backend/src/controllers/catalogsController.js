import { query } from '../database/pool.js'

const catalogMap = {
  categorias: {
    table: 'categorias',
    responseKey: 'categorias',
    hasDescricao: false
  },
  marcas: {
    table: 'marcas',
    responseKey: 'marcas',
    hasDescricao: false
  },
  localizacoes: {
    table: 'localizacoes',
    responseKey: 'localizacoes',
    hasDescricao: true
  }
}

function getCatalogConfig(tipo) {
  const config = catalogMap[tipo]

  if (!config) {
    throw new Error('Cadastro inválido.')
  }

  return config
}

async function listCatalog(tipo, res) {
  try {
    const config = getCatalogConfig(tipo)

    const result = await query(
      `select * from ${config.table} order by nome asc`
    )

    res.json({
      [config.responseKey]: result.rows
    })
  } catch (error) {
    console.error('Erro ao listar cadastro:', error)

    res.status(500).json({
      error: 'Erro ao listar cadastro.'
    })
  }
}

export async function listCategorias(req, res) {
  return listCatalog('categorias', res)
}

export async function listMarcas(req, res) {
  return listCatalog('marcas', res)
}

export async function listLocalizacoes(req, res) {
  return listCatalog('localizacoes', res)
}

export async function createCatalog(req, res) {
  try {
    const { tipo } = req.params
    const { nome, descricao = null } = req.body || {}

    const config = getCatalogConfig(tipo)
    const nomeLimpo = String(nome || '').trim()

    if (!nomeLimpo) {
      return res.status(400).json({
        error: 'Nome é obrigatório.'
      })
    }

    let result

    if (config.hasDescricao) {
      result = await query(
        `insert into ${config.table} (nome, descricao, ativo)
         values ($1, $2, true)
         returning *`,
        [nomeLimpo, descricao || null]
      )
    } else {
      result = await query(
        `insert into ${config.table} (nome, ativo)
         values ($1, true)
         returning *`,
        [nomeLimpo]
      )
    }

    res.status(201).json({
      item: result.rows[0]
    })
  } catch (error) {
    console.error('Erro ao criar cadastro:', error)

    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Já existe um cadastro com esse nome.'
      })
    }

    res.status(500).json({
      error: 'Erro ao criar cadastro.'
    })
  }
}

export async function updateCatalog(req, res) {
  try {
    const { tipo, id } = req.params
    const { nome, descricao, ativo } = req.body || {}

    const config = getCatalogConfig(tipo)

    const updates = []
    const values = []

    if (nome !== undefined) {
      const nomeLimpo = String(nome || '').trim()

      if (!nomeLimpo) {
        return res.status(400).json({
          error: 'Nome não pode ficar vazio.'
        })
      }

      values.push(nomeLimpo)
      updates.push(`nome = $${values.length}`)
    }

    if (config.hasDescricao && descricao !== undefined) {
      values.push(descricao || null)
      updates.push(`descricao = $${values.length}`)
    }

    if (ativo !== undefined) {
      values.push(Boolean(ativo))
      updates.push(`ativo = $${values.length}`)
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'Nenhum campo informado para atualizar.'
      })
    }

    values.push(id)

    const result = await query(
      `update ${config.table}
       set ${updates.join(', ')}, updated_at = now()
       where id = $${values.length}
       returning *`,
      values
    )

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: 'Cadastro não encontrado.'
      })
    }

    res.json({
      item: result.rows[0]
    })
  } catch (error) {
    console.error('Erro ao atualizar cadastro:', error)

    res.status(500).json({
      error: 'Erro ao atualizar cadastro.'
    })
  }
}
