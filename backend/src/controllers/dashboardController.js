import { query } from '../database/pool.js'

export async function dashboard(req, res) {
  const total = await query('select count(*)::int as total from itens')
  const porStatus = await query('select status, count(*)::int as total from itens group by status')
  const porCategoria = await query(
    `select coalesce(c.nome, 'Sem categoria') as categoria, count(*)::int as total
     from itens i left join categorias c on c.id = i.categoria_id
     group by c.nome order by total desc`
  )
  const termos = await query('select status, count(*)::int as total from termos_responsabilidade group by status')

  res.json({
    total_ativos: total.rows[0].total,
    ativos_por_status: porStatus.rows,
    ativos_por_categoria: porCategoria.rows,
    termos_por_status: termos.rows,
  })
}
