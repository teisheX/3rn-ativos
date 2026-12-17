import { query } from '../database/pool.js'

function getNested(obj, paths) {
  for (const path of paths) {
    const value = path.split('.').reduce((acc, key) => acc?.[key], obj)
    if (value !== undefined && value !== null && value !== '') return value
  }
  return null
}

function collectPossibleTokens(payload) {
  const tokens = new Set()

  const paths = [
    'token',
    'doc_token',
    'document_token',
    'document.token',
    'doc.token',
    'doc_token',
    'original_file',
    'signed_file',
    'document.signed_file',
    'doc.signed_file',
    'signer.token',
    'signer.signer_token',
    'signers.0.token',
    'signers.0.signer_token',
    'signer.external_id',
    'signers.0.external_id',
    'external_id'
  ]

  for (const path of paths) {
    const value = getNested(payload, [path])
    if (typeof value === 'string' && value.trim()) tokens.add(value.trim())
  }

  const text = JSON.stringify(payload)
  const tokenMatches = text.match(/[a-f0-9]{32,}|[A-Za-z0-9_-]{20,}/g) || []
  for (const token of tokenMatches) {
    tokens.add(token)
  }

  return [...tokens]
}

function statusFromPayload(payload) {
  const text = JSON.stringify(payload).toLowerCase()

  if (
    text.includes('signed') ||
    text.includes('assinado') ||
    text.includes('doc_signed') ||
    text.includes('signature_finished') ||
    text.includes('completed') ||
    text.includes('conclu')
  ) {
    return 'assinado'
  }

  if (text.includes('rejected') || text.includes('recusado')) return 'recusado'
  if (text.includes('expired') || text.includes('expirado')) return 'expirado'
  if (text.includes('deleted') || text.includes('deletado')) return 'deletado'

  return 'atualizado'
}

function findSignedFile(payload) {
  return getNested(payload, [
    'signed_file',
    'document.signed_file',
    'doc.signed_file',
    'signed_file_url',
    'document.signed_file_url',
    'doc.signed_file_url',
    'file',
    'document.file',
    'doc.file'
  ])
}

function findSelfie(payload) {
  return getNested(payload, [
    'signer.selfie_photo_url',
    'signers.0.selfie_photo_url',
    'selfie_photo_url',
    'selfie_url',
    'signer.selfie_url',
    'signers.0.selfie_url'
  ])
}

function findSignature(payload) {
  return getNested(payload, [
    'signer.signature_image_url',
    'signers.0.signature_image_url',
    'signature_image_url',
    'signature_url',
    'signer.signature_url',
    'signers.0.signature_url'
  ])
}

export async function zapsignWebhook(req, res) {
  const payload = req.body || {}

  console.log('Webhook ZapSign recebido:', JSON.stringify(payload, null, 2))

  const possibleTokens = collectPossibleTokens(payload)
  const status = statusFromPayload(payload)
  const signedFile = findSignedFile(payload)
  const selfie = findSelfie(payload)
  const signature = findSignature(payload)

  let result = { rows: [] }

  for (const documentToken of possibleTokens) {
    result = await query(
      `update termos_responsabilidade set
        status=$1,
        pdf_assinado_url=coalesce($2, pdf_assinado_url),
        signer_selfie_photo_url=coalesce($3, signer_selfie_photo_url),
        signature_image_url=coalesce($4, signature_image_url),
        signer_signed_at=case when $1='assinado' then now() else signer_signed_at end,
        webhook_payload=$5,
        updated_at=now()
       where zapsign_document_token=$6
          or zapsign_sign_url ilike '%' || $6 || '%'
       returning id, status`,
      [status, signedFile || null, selfie || null, signature || null, payload, documentToken]
    )

    if (result.rows.length > 0) {
      console.log('Termo atualizado via webhook ZapSign:', {
        documentToken,
        status,
        updated: result.rows.length
      })

      return res.json({
        success: true,
        status,
        updated: result.rows.length,
        matched_by: documentToken
      })
    }
  }

  console.warn('Webhook ZapSign recebido, mas nenhum termo foi encontrado.', {
    status,
    possibleTokens,
    signedFile
  })

  return res.json({
    success: false,
    status,
    updated: 0,
    message: 'Webhook recebido, mas nenhum termo foi encontrado para os tokens recebidos.',
    possibleTokens
  })
}
