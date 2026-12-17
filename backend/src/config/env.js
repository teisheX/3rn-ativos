import 'dotenv/config'

export const env = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  zapsignApiToken: process.env.ZAPSIGN_API_TOKEN || '',
  zapsignMock: String(process.env.ZAPSIGN_MOCK || 'false').toLowerCase() === 'true',
}

if (!env.databaseUrl) {
  throw new Error('DATABASE_URL não configurada')
}
