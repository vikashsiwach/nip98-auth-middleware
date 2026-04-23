import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools'
import axios from 'axios'
import { Buffer } from 'buffer'

const sk = generateSecretKey()
const pk = getPublicKey(sk)

async function testAuth() {
  const fullUrl = 'http://localhost:3000/admin/config'
  const method = 'POST'

  console.log('Testing with pubkey:', pk)

  // 1. Valid request — should return 200
  const eventTemplate = {
    kind: 27235,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ['u', fullUrl],
      ['method', method]
    ],
    content: ''
  }

  const signedEvent = finalizeEvent(eventTemplate, sk)
  const token = Buffer.from(JSON.stringify(signedEvent)).toString('base64')

  try {
    const response = await axios.post(fullUrl, {}, {
      headers: { 'Authorization': `Nostr ${token}` }
    })
    console.log(' Valid request:',response.status, response.data)
  } catch (error: any) {
    console.error('Valid request failed:', error.response?.data || error.message)
  }

  // 2. Wrong URL — should return 401
  const wrongUrlEvent = finalizeEvent({
    kind: 27235,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ['u', 'http://localhost:3000/wrong/endpoint'],
      ['method', method]
    ],
    content: ''
  }, sk)
  const wrongUrlToken = Buffer.from(JSON.stringify(wrongUrlEvent)).toString('base64')

  try {
    await axios.post(fullUrl, {}, {
      headers: { 'Authorization': `Nostr ${wrongUrlToken}` }
    })
    console.error(' Wrong URL test should have returned 401')
  } catch (error: any) {
    console.log('Wrong URL correctly rejected:',error.response?.status, error.response?.data)
  }

  // 3. Expired timestamp — should return 401
  const expiredEvent = finalizeEvent({
    kind: 27235,
    created_at: Math.floor(Date.now() / 1000) - 120, // 2 minutes ago
    tags: [
      ['u', fullUrl],
      ['method', method]
    ],
    content: ''
  }, sk)
  const expiredToken = Buffer.from(JSON.stringify(expiredEvent)).toString('base64')

  try {
    await axios.post(fullUrl, {}, {
      headers: { 'Authorization': `Nostr ${expiredToken}` }
    })
    console.error(' Expired timestamp test should have returned 401')
  } catch (error: any) {
    console.log(' Expired timestamp correctly rejected:',error.response?.status, error.response?.data)
  }

  // 4. Wrong method — should return 401
  const wrongMethodEvent = finalizeEvent({
    kind: 27235,
    created_at: Math.floor(Date.now() / 1000),
    tags: [
      ['u', fullUrl],
      ['method', 'GET']
    ],
    content: ''
  }, sk)
  const wrongMethodToken = Buffer.from(JSON.stringify(wrongMethodEvent)).toString('base64')

  try {
    await axios.post(fullUrl, {}, {
      headers: { 'Authorization': `Nostr ${wrongMethodToken}` }
    })
    console.error(' Wrong method test should have returned 401')
  } catch (error: any) {
    console.log(' Wrong method correctly rejected:',error.response?.status, error.response?.data)
  }

  // 5. No Authorization header — should return 401
  try {
    await axios.post(fullUrl, {})
    console.error(' Missing header test should have returned 401')
  } catch (error: any) {
    console.log('Missing header correctly rejected:', error.response?.status, error.response?.data)
  }
}

testAuth()