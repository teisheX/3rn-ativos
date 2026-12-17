import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

async function loginAdmin() {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@3rn.test', senha: 'Admin@123' })

  return response.body.token
}

describe('3RN Ativos API', () => {
  it('deve responder health check', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.ok).toBe(true)
  })

  it('deve fazer login com admin de teste', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@3rn.test', senha: 'Admin@123' })

    expect(response.status).toBe(200)
    expect(response.body.token).toBeTruthy()
    expect(response.body.usuario.role).toBe('admin')
  })

  it('deve bloquear rota sem token', async () => {
    const response = await request(app).get('/api/ativos')
    expect(response.status).toBe(401)
  })

  it('deve listar ativos com token', async () => {
    const token = await loginAdmin()
    const response = await request(app)
      .get('/api/ativos')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(Array.isArray(response.body.itens)).toBe(true)
  })

  it('deve retornar dados do dashboard', async () => {
    const token = await loginAdmin()
    const response = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`)

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('total_ativos')
  })
})
